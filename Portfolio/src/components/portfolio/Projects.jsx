import React, { useState } from 'react';
import {
  ExternalLink,
  Github,
  Layers,
  Sparkles,
  ArrowUpRight,
  Info,
  X,
  CheckCircle,
  Database,
  Cpu,
  Terminal,
  Activity,
  Play
} from 'lucide-react';
import { projectShowcase } from '../../data/portfolioData';

export default function Projects({ onOpenDemo }) {
  const [selectedProject, setSelectedProject] = useState(null);

  const flagship = projectShowcase.find((p) => p.featured);
  const otherProjects = projectShowcase.filter((p) => !p.featured);

  return (
    <section id="projects" className="py-24 relative cyber-grid" style={{ background: '#080B10' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full font-mono text-xs text-[#00F5A0] mb-3"
            style={{
              background: 'rgba(0, 245, 160, 0.08)',
              border: '1px solid rgba(0, 245, 160, 0.25)'
            }}
          >
            <span>ENGINEERED ARTIFACTS</span>
          </div>
          <h2 className="font-heading font-bold text-3xl sm:text-4xl text-[#F5F7FA] mb-4">
            Featured Projects
          </h2>
          <p className="text-base text-[#A0AAB8]">
            High-impact applications spanning autonomous enterprise decision systems, NLP document categorization, and AI code intelligence.
          </p>
          <div
            className="w-16 h-1 mx-auto rounded-full mt-4"
            style={{
              background: 'linear-gradient(to right, #00F5A0, #00C8FF)'
            }}
          />
        </div>

        {/* Bento Grid Architecture */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch mb-12">

          {/* PROJECT 01: FLAGSHIP PROJECT (LARGEST FEATURED CARD - 12 cols on desktop) */}
          {flagship && (
            <div className="lg:col-span-12">
              <div
                className="glass-card rounded-2xl p-6 sm:p-10 relative overflow-hidden group"
                style={{
                  background: 'linear-gradient(145deg, #141B26 0%, #0F1622 100%)',
                  border: '1px solid rgba(0, 245, 160, 0.4)',
                  boxShadow: '0 20px 50px -20px rgba(0, 245, 160, 0.2)'
                }}
              >
                {/* Decorative Top Accent Bar */}
                <div
                  className="absolute top-0 left-0 right-0 h-1"
                  style={{
                    background: 'linear-gradient(to right, #00F5A0, #00C8FF)'
                  }}
                />

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">

                  {/* Left Column: Project Identity & Story */}
                  <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
                    <div>
                      {/* Top Badges */}
                      <div className="flex flex-wrap items-center gap-2 mb-4">
                        <span className="badge-accent font-bold text-xs py-1 px-3">
                          {flagship.badge}
                        </span>
                        <span className="badge-cyan text-xs py-1 px-3">
                          {flagship.category}
                        </span>
                      </div>

                      {/* Title */}
                      <h3 className="font-heading font-bold text-2xl sm:text-3xl lg:text-4xl text-[#F5F7FA] mb-4 group-hover:text-[#00F5A0] transition-colors">
                        {flagship.name}
                      </h3>

                      {/* Description */}
                      <p className="text-base text-[#A0AAB8] leading-relaxed mb-6">
                        "{flagship.description}"
                      </p>

                      {/* Key Highlights */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                        {flagship.highlights.map((h, i) => (
                          <div
                            key={i}
                            className="flex items-start gap-2.5 p-2.5 rounded-lg text-xs sm:text-sm text-[#F5F7FA]"
                            style={{
                              background: 'rgba(8, 11, 16, 0.6)',
                              border: '1px solid #273140'
                            }}
                          >
                            <CheckCircle className="w-4 h-4 text-[#00F5A0] shrink-0 mt-0.5" />
                            <span>{h}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Tech Badges */}
                    <div>
                      <div className="text-xs font-mono uppercase tracking-wider text-[#64748B] mb-2.5">
                        Core Architecture Stack:
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {flagship.technologies.map((t) => (
                          <span key={t} className="badge-tech text-xs">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#273140]">
                      {flagship.hasLiveDemo && onOpenDemo && (
                        <button
                          onClick={onOpenDemo}
                          className="btn-primary text-xs sm:text-sm py-2.5 px-5"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          <span>Launch Live Copilot Demo</span>
                        </button>
                      )}

                      <button
                        onClick={() => setSelectedProject(flagship)}
                        className="btn-secondary text-xs sm:text-sm py-2.5 px-4"
                      >
                        <Info className="w-4 h-4 text-[#00C8FF]" />
                        <span>View System Details</span>
                      </button>

                      <a
                        href={flagship.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-secondary text-xs sm:text-sm py-2.5 px-4"
                      >
                        <Github className="w-4 h-4" />
                        <span>GitHub Repo</span>
                      </a>
                    </div>
                  </div>

                  {/* Right Column: Visual System Dashboard Preview Placeholder */}
                  <div className="lg:col-span-5">
                    <div
                      className="rounded-xl p-5 border relative overflow-hidden"
                      style={{
                        background: 'rgba(8, 11, 16, 0.9)',
                        borderColor: '#273140'
                      }}
                    >
                      {/* Window Frame Bar */}
                      <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#273140]">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
                          <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                          <span className="font-mono text-[11px] text-[#A0AAB8] ml-2">
                            copilot-engine.py
                          </span>
                        </div>
                        <span className="badge-accent text-[10px] py-0.5 px-2">
                          90-Day ML Horizon
                        </span>
                      </div>

                      {/* Mock Interactive Data Metric Cards */}
                      <div className="space-y-3 font-mono text-xs">
                        <div
                          className="p-3 rounded-lg flex items-center justify-between"
                          style={{ background: '#141B26', border: '1px solid #273140' }}
                        >
                          <div className="flex items-center gap-2">
                            <Activity className="w-4 h-4 text-[#00F5A0]" />
                            <span className="text-[#A0AAB8]">Forecasting Model</span>
                          </div>
                          <span className="text-[#00F5A0] font-semibold">XGBoost Regressor</span>
                        </div>

                        <div
                          className="p-3 rounded-lg flex items-center justify-between"
                          style={{ background: '#141B26', border: '1px solid #273140' }}
                        >
                          <div className="flex items-center gap-2">
                            <Cpu className="w-4 h-4 text-[#00C8FF]" />
                            <span className="text-[#A0AAB8]">Dual Engine Dispatch</span>
                          </div>
                          <span className="text-[#00C8FF] font-semibold">SQL + Gemini LLM</span>
                        </div>

                        <div
                          className="p-3 rounded-lg flex items-center justify-between"
                          style={{ background: '#141B26', border: '1px solid #273140' }}
                        >
                          <div className="flex items-center gap-2">
                            <Database className="w-4 h-4 text-[#00F5A0]" />
                            <span className="text-[#A0AAB8]">Audit Subsystem</span>
                          </div>
                          <span className="text-[#F5F7FA]">SHAP TreeExplainer</span>
                        </div>
                      </div>

                      {/* Live Demo Teaser Callout */}
                      <div
                        className="mt-4 p-3 rounded-lg border text-center transition-all cursor-pointer"
                        style={{
                          background: 'rgba(0, 245, 160, 0.05)',
                          borderColor: 'rgba(0, 245, 160, 0.25)'
                        }}
                        onClick={onOpenDemo}
                      >
                        <span className="text-xs font-mono text-[#00F5A0]">
                          ⚡ Click to launch integrated enterprise dashboard demo
                        </span>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          )}

          {/* PROJECT 02 & PROJECT 03: TWO COLUMN BENTO CARDS */}
          {otherProjects.map((proj) => (
            <div key={proj.id} className="lg:col-span-6 flex">
              <div
                className="glass-card rounded-2xl p-6 sm:p-8 flex flex-col justify-between w-full group"
                style={{
                  background: 'rgba(20, 27, 38, 0.85)',
                  border: '1px solid #273140'
                }}
              >
                <div>
                  {/* Badges */}
                  <div className="flex flex-wrap items-center gap-2 mb-4">
                    <span className="badge-cyan text-xs py-0.5 px-2.5">
                      {proj.badge}
                    </span>
                    <span className="font-mono text-xs text-[#64748B]">
                      {proj.category}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="font-heading font-bold text-xl sm:text-2xl text-[#F5F7FA] mb-3 group-hover:text-[#00F5A0] transition-colors">
                    {proj.name}
                  </h3>

                  {/* Description */}
                  <p className="text-sm sm:text-base text-[#A0AAB8] leading-relaxed mb-6">
                    "{proj.description}"
                  </p>

                  {/* Highlights */}
                  <div className="space-y-2 mb-6">
                    {proj.highlights.map((h, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs sm:text-sm text-[#F5F7FA]">
                        <CheckCircle className="w-3.5 h-3.5 text-[#00F5A0] shrink-0" />
                        <span>{h}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  {/* Tech stack */}
                  <div className="pt-4 border-t border-[#273140] mb-5">
                    <div className="text-xs font-mono uppercase tracking-wider text-[#64748B] mb-2">
                      Technologies:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {proj.technologies.map((t) => (
                        <span key={t} className="badge-tech text-xs">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Card Buttons */}
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setSelectedProject(proj)}
                      className="btn-secondary text-xs py-2 px-3.5 flex-1"
                    >
                      <Info className="w-3.5 h-3.5 text-[#00C8FF]" />
                      <span>View Details</span>
                    </button>
                    <a
                      href={proj.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary text-xs py-2 px-3.5"
                      title="GitHub Repository"
                    >
                      <Github className="w-3.5 h-3.5" />
                      <span>Code</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          ))}

        </div>

      </div>

      {/* Interactive Project Details Modal */}
      {selectedProject && (
        <div className="modal-overlay" onClick={() => setSelectedProject(null)}>
          <div
            className="glass-card max-w-2xl w-full p-6 sm:p-8 rounded-2xl relative max-h-[90vh] overflow-y-auto"
            style={{
              background: '#111722',
              border: '1px solid #273140',
              boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.9)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              onClick={() => setSelectedProject(null)}
              className="absolute top-5 right-5 p-2 rounded-lg text-[#A0AAB8] hover:text-white bg-slate-800/80 border border-slate-700"
              aria-label="Close dialog"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="mb-6">
              <span className="badge-accent text-xs mb-2">
                {selectedProject.badge}
              </span>
              <h3 className="font-heading font-bold text-2xl text-[#F5F7FA] mt-1 mb-2">
                {selectedProject.name}
              </h3>
              <span className="font-mono text-xs text-[#00C8FF]">
                {selectedProject.category}
              </span>
            </div>

            {/* Problem & Solution */}
            {selectedProject.detailedOverview && (
              <div className="space-y-4 mb-6">
                <div className="p-4 rounded-xl bg-[#141B26] border border-[#273140]">
                  <div className="font-mono text-xs text-[#00F5A0] uppercase font-bold mb-1">
                    Problem Statement
                  </div>
                  <p className="text-sm text-[#A0AAB8] leading-relaxed">
                    {selectedProject.detailedOverview.problem}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#141B26] border border-[#273140]">
                  <div className="font-mono text-xs text-[#00C8FF] uppercase font-bold mb-1">
                    Engineered Solution
                  </div>
                  <p className="text-sm text-[#A0AAB8] leading-relaxed">
                    {selectedProject.detailedOverview.solution}
                  </p>
                </div>

                <div>
                  <div className="font-mono text-xs text-[#64748B] uppercase font-bold mb-2">
                    Architectural Pipeline
                  </div>
                  <div className="space-y-2">
                    {selectedProject.detailedOverview.architecture.map((step, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2.5 p-2 rounded-lg bg-[#080B10] border border-[#273140] text-xs font-mono text-[#F5F7FA]"
                      >
                        <span className="w-5 h-5 rounded-md bg-slate-800 flex items-center justify-center text-[#00F5A0] text-[10px]">
                          {idx + 1}
                        </span>
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Technologies */}
            <div className="mb-6">
              <div className="text-xs font-mono text-[#64748B] uppercase mb-2">
                Technologies Utilized
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedProject.technologies.map((t) => (
                  <span key={t} className="badge-tech text-xs">
                    {t}
                  </span>
                ))}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-[#273140]">
              <a
                href={selectedProject.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary text-xs py-2 px-4"
              >
                <Github className="w-4 h-4" />
                <span>Visit Repository</span>
              </a>

              {selectedProject.hasLiveDemo && onOpenDemo && (
                <button
                  onClick={() => {
                    setSelectedProject(null);
                    onOpenDemo();
                  }}
                  className="btn-primary text-xs py-2 px-4"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Launch Live Demo</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
