import React, { useState } from 'react';
import {
  Code,
  Brain,
  Boxes,
  Server,
  Database,
  Terminal,
  Cloud,
  Check,
  Search
} from 'lucide-react';
import { technicalSkills } from '../../data/portfolioData';

export default function Skills() {
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const categoryIcons = {
    'PROGRAMMING': <Code className="w-5 h-5 text-[#00F5A0]" />,
    'AI & GENERATIVE AI': <Brain className="w-5 h-5 text-[#00C8FF]" />,
    'AI FRAMEWORKS & TOOLS': <Boxes className="w-5 h-5 text-[#00F5A0]" />,
    'WEB & BACKEND': <Server className="w-5 h-5 text-[#00C8FF]" />,
    'DATABASE': <Database className="w-5 h-5 text-[#00F5A0]" />,
    'DEVELOPER TOOLS': <Terminal className="w-5 h-5 text-[#00C8FF]" />,
    'CLOUD': <Cloud className="w-5 h-5 text-[#00F5A0]" />
  };

  const filteredCategories = technicalSkills.filter((cat) => {
    const matchesCategory = selectedCategory === 'ALL' || cat.category === selectedCategory;
    if (!matchesCategory) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      cat.category.toLowerCase().includes(q) ||
      cat.skills.some((s) => s.toLowerCase().includes(q))
    );
  });

  return (
    <section id="skills" className="py-24 relative cyber-grid">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full font-mono text-xs text-[#00C8FF] mb-3"
            style={{
              background: 'rgba(0, 200, 255, 0.08)',
              border: '1px solid rgba(0, 200, 255, 0.25)'
            }}
          >
            <span>ENGINEERING ARSENAL</span>
          </div>
          <h2 className="font-heading font-bold text-3xl sm:text-4xl text-[#F5F7FA] mb-4">
            Technical Expertise
          </h2>
          <p className="text-base text-[#A0AAB8]">
            Practical stack spanning machine learning algorithms, generative models, backend systems, and modern software tooling.
          </p>
          <div
            className="w-16 h-1 mx-auto rounded-full mt-4"
            style={{
              background: 'linear-gradient(to right, #00F5A0, #00C8FF)'
            }}
          />
        </div>

        {/* Filter Controls & Search */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-10">

          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 w-full sm:w-auto scrollbar-none">
            <button
              onClick={() => setSelectedCategory('ALL')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-medium transition-all duration-200 whitespace-nowrap ${
                selectedCategory === 'ALL'
                  ? 'bg-[#00F5A0] text-[#080B10] font-semibold shadow-lg shadow-[#00F5A0]/20'
                  : 'bg-slate-800/60 text-[#A0AAB8] hover:text-white border border-[#273140]'
              }`}
            >
              ALL CATEGORIES
            </button>
            {technicalSkills.map((cat) => (
              <button
                key={cat.category}
                onClick={() => setSelectedCategory(cat.category)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all duration-200 whitespace-nowrap ${
                  selectedCategory === cat.category
                    ? 'bg-[#00F5A0] text-[#080B10] font-semibold shadow-lg shadow-[#00F5A0]/20'
                    : 'bg-slate-800/60 text-[#A0AAB8] hover:text-white border border-[#273140]'
                }`}
              >
                {cat.category}
              </button>
            ))}
          </div>

          {/* Quick Search */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              placeholder="Search skill (e.g. Python, RAG)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg text-xs font-mono text-[#F5F7FA] bg-[#141B26] border border-[#273140] focus:outline-none focus:border-[#00F5A0] transition-colors"
            />
          </div>

        </div>

        {/* Skills Category Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCategories.map((group) => (
            <div
              key={group.category}
              className="glass-card p-6 rounded-2xl flex flex-col justify-between"
              style={{
                background: 'rgba(20, 27, 38, 0.75)',
                border: '1px solid #273140'
              }}
            >
              <div>
                {/* Category Header */}
                <div className="flex items-center gap-3 pb-4 mb-5 border-b border-[#273140]">
                  <div
                    className="p-2.5 rounded-xl flex items-center justify-center"
                    style={{
                      background: 'rgba(8, 11, 16, 0.9)',
                      border: '1px solid rgba(39, 49, 64, 0.9)'
                    }}
                  >
                    {categoryIcons[group.category] || <Code className="w-5 h-5 text-[#00F5A0]" />}
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-base text-[#F5F7FA]">
                      {group.category}
                    </h3>
                    <span className="font-mono text-[11px] text-[#64748B]">
                      {group.skills.length} core competencies
                    </span>
                  </div>
                </div>

                {/* Skill Pills */}
                <div className="flex flex-wrap gap-2">
                  {group.skills.map((skill) => (
                    <div
                      key={skill}
                      className="badge-tech flex items-center gap-1.5 py-1.5 px-3 rounded-lg text-xs"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00F5A0]" />
                      <span>{skill}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom Verification Note */}
              <div className="mt-6 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-[#64748B]">
                <span>Applied in Production</span>
                <Check className="w-3.5 h-3.5 text-[#00F5A0]" />
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
