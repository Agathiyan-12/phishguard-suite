import React, { useState } from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    LineChart, Line, AreaChart, Area, PieChart, Pie, Cell
} from 'recharts';
import {
    Shield, AlertTriangle, CheckCircle, Mail, Users, MousePointer2,
    TrendingUp, Activity, Terminal, Lock
} from 'lucide-react';
import { motion } from 'framer-motion';

const simulationData = [
    { name: 'Jan', phishing: 45, legit: 85, clicks: 12 },
    { name: 'Feb', phishing: 32, legit: 92, clicks: 8 },
    { name: 'Mar', phishing: 58, legit: 78, clicks: 15 },
    { name: 'Apr', phishing: 28, legit: 105, clicks: 5 },
    { name: 'May', phishing: 35, legit: 98, clicks: 7 },
    { name: 'Jun', phishing: 50, legit: 88, clicks: 11 },
];

const pieData = [
    { name: 'Detected', value: 75, color: '#00f2ff' },
    { name: 'Bypassed', value: 15, color: '#ff00c8' },
    { name: 'Reported', value: 10, color: '#7000ff' },
];

const Dashboard = () => {
    const [selectedStat, setSelectedStat] = useState('Overview');

    return (
        <div className="min-h-screen p-8 space-y-8">
            {/* Header */}
            <header className="flex justify-between items-center">
                <div>
                    <h1 className="text-4xl font-bold gradient-text mb-2 tracking-tighter">PHISHGUARD SUITE</h1>
                    <p className="text-gray-400 font-mono">CORE DEFENSE PROTOCOL v1.0.4 // STATUS: ACTIVE</p>
                </div>
                <div className="flex gap-4">
                    <div className="quantum-card flex items-center gap-2 py-2 px-4">
                        <Activity className="text-primary animate-pulse" size={18} />
                        <span className="text-sm font-mono text-primary">SCANNER ONLINE</span>
                    </div>
                    <div className="quantum-card flex items-center gap-2 py-2 px-4">
                        <Lock className="text-secondary" size={18} />
                        <span className="text-sm font-mono text-secondary">V3 ENCRYPTION</span>
                    </div>
                </div>
            </header>

            {/* Hero Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {[
                    { icon: Mail, label: 'Emails Scanned', value: '12,842', trend: '+12%', color: 'var(--primary)' },
                    { icon: AlertTriangle, label: 'Phishing Detected', value: '482', trend: '+5%', color: 'var(--accent)' },
                    { icon: Users, label: 'Simulation Users', value: '850', trend: '0%', color: 'var(--secondary)' },
                    { icon: MousePointer2, label: 'Click Rate', value: '2.4%', trend: '-0.8%', color: '#4ade80' },
                ].map((stat, i) => (
                    <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="quantum-card group"
                    >
                        <div className="flex justify-between items-start mb-4">
                            <div className="p-2 rounded-lg bg-surface-border group-hover:bg-primary/20 transition-colors">
                                <stat.icon style={{ color: stat.color }} size={24} />
                            </div>
                            <span className="text-xs font-mono" style={{ color: stat.trend.startsWith('+') ? '#ff4040' : '#4ade80' }}>
                                {stat.trend}
                            </span>
                        </div>
                        <h3 className="text-gray-400 text-sm mb-1">{stat.label}</h3>
                        <div className="text-3xl font-bold tracking-tight">{stat.value}</div>
                    </motion.div>
                ))}
            </div>

            {/* Main Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 quantum-card h-[400px]">
                    <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                        <TrendingUp size={20} className="text-primary" />
                        Simulation Engagement Trends
                    </h3>
                    <ResponsiveContainer width="100%" height="85%">
                        <AreaChart data={simulationData}>
                            <defs>
                                <linearGradient id="colorPhish" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#00f2ff" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#00f2ff" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                            <XAxis dataKey="name" stroke="#666" fontSize={12} tickLine={false} axisLine={false} />
                            <YAxis stroke="#666" fontSize={12} tickLine={false} axisLine={false} />
                            <Tooltip
                                contentStyle={{ backgroundColor: '#111', border: '1px solid #333', borderRadius: '8px' }}
                                itemStyle={{ color: '#00f2ff' }}
                            />
                            <Area type="monotone" dataKey="phishing" stroke="#00f2ff" fillOpacity={1} fill="url(#colorPhish)" strokeWidth={3} />
                            <Area type="monotone" dataKey="clicks" stroke="#ff00c8" fill="transparent" strokeWidth={2} strokeDasharray="5 5" />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                <div className="quantum-card h-[400px]">
                    <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                        <Shield size={20} className="text-secondary" />
                        Security Response Distribution
                    </h3>
                    <ResponsiveContainer width="100%" height="85%">
                        <PieChart>
                            <Pie
                                data={pieData}
                                innerRadius={80}
                                outerRadius={100}
                                paddingAngle={8}
                                dataKey="value"
                            >
                                {pieData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{ backgroundColor: '#111', border: '1px solid #333', borderRadius: '8px' }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="flex justify-center gap-4 mt-2">
                        {pieData.map((d, i) => (
                            <div key={i} className="flex items-center gap-1">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }}></div>
                                <span className="text-[10px] text-gray-400 font-mono uppercase">{d.name}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Activity Log */}
            <div className="quantum-card">
                <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                    <Terminal size={20} className="text-accent" />
                    Live Forensic Activity Log
                </h3>
                <div className="space-y-4 font-mono text-xs">
                    {[
                        { time: '20:31:05', msg: 'HEURISTIC ANALYSIS COMPLETE: 0x4f2a', type: 'info' },
                        { time: '20:31:12', msg: 'SUSPICIOUS URL DETECTED: hxxp://secure-login.bit-ly.net', type: 'error' },
                        { time: '20:32:01', msg: 'ML MODEL WEIGHTS UPDATED (EPOCH 42)', type: 'success' },
                        { time: '20:32:45', msg: 'EXTERNAL EXTENSION SYNC SUCCESSFUL', type: 'info' },
                    ].map((log, i) => (
                        <div key={i} className="flex gap-4 p-3 border-l-2 border-surface-border hover:bg-white/5 transition-colors">
                            <span className="text-gray-500">[{log.time}]</span>
                            <span className={log.type === 'error' ? 'text-accent' : log.type === 'success' ? 'text-primary' : 'text-gray-300'}>
                                {log.msg}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
