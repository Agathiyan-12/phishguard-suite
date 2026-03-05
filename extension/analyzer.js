class EmailAnalyzer {
    constructor() {
        this.results = {
            senderDomain: null,
            returnPath: null,
            replyTo: null,
            spf: null,
            dkim: null,
            dmarc: null,
            hops: [],
            riskScore: 0,
            warnings: []
        };
    }

    parseHeaders(rawHeaders) {
        if (!rawHeaders) return null;

        this.extractAuthResults(rawHeaders);
        this.extractBasicInfo(rawHeaders);
        this.extractHops(rawHeaders);
        this.calculateRiskScore();

        return this.results;
    }

    extractAuthResults(headers) {
        const authMatch = headers.match(/Authentication-Results:.*?(?=\n[\S]|\n\n|$)/is);
        if (authMatch) {
            const authBlock = authMatch[0].toLowerCase();

            if (authBlock.includes('spf=pass')) this.results.spf = 'pass';
            else if (authBlock.includes('spf=fail') || authBlock.includes('spf=softfail')) this.results.spf = 'fail';

            if (authBlock.includes('dkim=pass')) this.results.dkim = 'pass';
            else if (authBlock.includes('dkim=fail')) this.results.dkim = 'fail';

            if (authBlock.includes('dmarc=pass')) this.results.dmarc = 'pass';
            else if (authBlock.includes('dmarc=fail')) this.results.dmarc = 'fail';

            if (this.results.spf === 'fail') this.results.warnings.push('SPF alignment failed. Sender IP may be spoofed.');
            if (this.results.dkim === 'fail') this.results.warnings.push('DKIM signature invalid. Email content may have been altered.');
            if (this.results.dmarc === 'fail') this.results.warnings.push('DMARC policy failed. High risk of spoofing.');
        }
    }

    extractBasicInfo(headers) {
        const fromMatch = headers.match(/^From:.*?<.*?@(.*?)>/im) || headers.match(/^From:.*?@([\w.-]+)/im);
        if (fromMatch) this.results.senderDomain = fromMatch[1].trim();

        const returnPathMatch = headers.match(/^Return-Path:\s*<?(.*?)>?\s*$/im);
        if (returnPathMatch) this.results.returnPath = returnPathMatch[1].trim();

        const replyToMatch = headers.match(/^Reply-To:\s*<?(.*?)>?\s*$/im);
        if (replyToMatch) {
            this.results.replyTo = replyToMatch[1].trim();
            if (this.results.replyTo && !this.results.replyTo.includes(this.results.senderDomain)) {
                this.results.warnings.push('Reply-To domain differs from From domain.');
            }
        }
    }

    extractHops(headers) {
        // 1. Identify the designated origin IP from specialized headers (most truthful)
        const designatedOrigin = this.findDesignatedOriginIp(headers);

        // 2. Extract standard Received hops
        const receivedRegex = /^Received:.*?(?=\n[\S]|\n\n|$)/gim;
        let match;
        const rawHops = [];
        while ((match = receivedRegex.exec(headers)) !== null) {
            rawHops.push(match[0].replace(/\n\s+/g, ' '));
        }
        rawHops.reverse(); // Transmission order

        const ipRegex = /\b(?:[0-9]{1,3}\.){3}[0-9]{1,3}\b/g;

        rawHops.forEach((hopStr, index) => {
            // Surgical extraction focusing on the 'from' section
            const fromMatch = hopStr.match(/from\s+(.*?)\s+(?:by|with|id|for|via|$)/i);
            const fromPart = fromMatch ? fromMatch[1] : hopStr;

            const ips = fromPart.match(ipRegex) || [];
            const publicIps = ips.filter(ip => !this.isPrivateIP(ip));

            let extractedIp = null;
            let hostname = null;

            if (publicIps.length > 0) {
                // Prioritize explicit bracketed IP [1.2.3.4]
                const explicitIpMatch = fromPart.match(/\[([0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3})\]/);
                extractedIp = (explicitIpMatch && !this.isPrivateIP(explicitIpMatch[1])) ? explicitIpMatch[1] : publicIps[0];
            } else {
                // Try to extract hostname if no public IP
                const hostPartMatch = fromPart.match(/^([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
                if (hostPartMatch && !hostPartMatch[0].includes('local')) {
                    hostname = hostPartMatch[0].replace(/^[.\s]+|[.\s]+$/g, '');
                }
            }

            if (extractedIp || hostname) {
                const target = extractedIp || hostname;
                const lastHop = this.results.hops[this.results.hops.length - 1];
                if (!lastHop || lastHop.ip !== target) {
                    this.results.hops.push({
                        hopNumber: index + 1,
                        ip: target,
                        isHostname: !!hostname,
                        raw: hopStr
                    });
                }
            }
        });

        // 3. Merge designated origin if it's missing from the trace
        if (designatedOrigin && !this.isPrivateIP(designatedOrigin)) {
            const exists = this.results.hops.some(h => h.ip === designatedOrigin);
            if (!exists) {
                this.results.hops.unshift({
                    hopNumber: 0,
                    ip: designatedOrigin,
                    raw: 'Designated Origin Header (X-Originating-IP/SES/SPF)',
                    isHostname: false,
                    isDesignated: true
                });
            } else {
                // Mark the existing hop as the designated origin
                const hop = this.results.hops.find(h => h.ip === designatedOrigin);
                if (hop) hop.isDesignated = true;
            }
        }

        // 4. Force mark the "True Origin" (first external hop)
        if (this.results.hops.length > 0) {
            // If we have a designated origin, it's the one. Otherwise, it's the first in list.
            const originIndex = this.results.hops.findIndex(h => h.isDesignated);
            const finalOriginIdx = originIndex !== -1 ? originIndex : 0;

            this.results.hops.forEach((h, i) => {
                h.hopNumber = i + 1;
                h.isOrigin = (i === finalOriginIdx);
            });
        }
    }

    findDesignatedOriginIp(headers) {
        // High-precision origin detection (MXToolbox/Google Toolbox style)
        const patterns = [
            /X-Originating-IP:\s*\[?([0-9.]+)/i,
            /X-Sender-IP:\s*([0-9.]+)/i,
            /X-Remote-IP:\s*([0-9.]+)/i,
            /X-Client-IP:\s*([0-9.]+)/i,
            /X-Real-IP:\s*([0-9.]+)/i,
            /client-ip=([0-9.]+)/i,
            /designate\s+([0-9.]+)\s+as\s+permitted\s+sender/i,
            /X-SES-Outgoing:\s*([0-9.]+)/i // Amazon SES specific
        ];

        for (const pattern of patterns) {
            const match = headers.match(pattern);
            if (match && match[1] && !this.isPrivateIP(match[1])) return match[1];
        }
        return null;
    }

    isPrivateIP(ip) {
        if (!ip || typeof ip !== 'string') return true;
        const parts = ip.split('.').map(Number);
        if (parts.length !== 4) return true;
        if (parts[0] === 10) return true;
        if (parts[0] === 127) return true;
        if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
        if (parts[0] === 192 && parts[1] === 168) return true;
        if (parts[0] === 169 && parts[1] === 254) return true;
        return false;
    }

    calculateRiskScore() {
        let score = 0;
        if (this.results.spf === 'fail') score += 30;
        if (this.results.dkim === 'fail') score += 30;
        if (this.results.dmarc === 'fail') score += 40;
        if (this.results.replyTo && (!this.results.replyTo.includes(this.results.senderDomain))) {
            score += 15;
        }
        this.results.riskScore = Math.min(score, 100);
    }
}
