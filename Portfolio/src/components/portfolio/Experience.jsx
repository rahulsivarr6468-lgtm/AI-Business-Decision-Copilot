import React, { useState } from 'react';
import { Briefcase, Calendar, ChevronDown, ChevronUp, MapPin, Building2, CheckCircle2 } from 'lucide-react';
import { experienceTimeline } from '../../data/portfolioData';

export default function Experience() {
  const [expandedId, setExpandedId] = useState(experienceTimeline[0].id);

  const toggleExpand = (id) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <section id="experience" className="py-24 relative" style={{ background: '#080B10' }}>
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
            <span>CAREER TRAJECTORY</span>
          </div>
          <h2 className="font-heading font-bold text-3xl sm:text-4xl text-[#F5F7FA] mb-4">
            Professional Experience
          </h2>
          <p className="text-base text-[#A0AAB8]">
            Practical industry internships delivering machine learning classifiers, REST APIs, and cloud IoT solutions.
          </p>
          <div
            className="w-16 h-1 mx-auto rounded-full mt-4"
            style={{
              background: 'linear-gradient(to right, #00F5A0, #00C8FF)'
            }}
          />
        </div>

        {/* Vertical Timeline Container */}
        <div className="max-w-4xl mx-auto relative pl-6 sm:pl-10">

          {/* Vertical Connecting Line */}
          <div
            className="absolute top-4 bottom-4 left-2 sm:left-4 w-0.5"
            style={{
              background: 'linear-gradient(to bottom, #00F5A0 0%, #00C8FF 70%, #273140 100%)'
            }}
          />

          <div className="space-y-10">
            {experienceTimeline.map((item, index) => {
              const isExpanded = expandedId === item.id;
              const isRecent = index === 0;

              return (
                <div key={item.id} className="relative group">

                  {/* Glowing Node Marker */}
                  <div
                    className="absolute -left-[30px] sm:-left-[38px] top-6 w-5 h-5 rounded-full flex items-center justify-center transition-all duration-300"
                    style={{
                      background: isRecent ? '#00F5A0' : '#141B26',
                      border: `2px solid ${isRecent ? '#00F5A0' : '#00C8FF'}`,
                      boxShadow: isRecent ? '0 0 16px rgba(0, 245, 160, 0.6)' : 'none'
                    }}
                  >
                    <div
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ background: isRecent ? '#080B10' : '#00C8FF' }}
                    />
                  </div>

                  {/* Experience Card */}
                  <div
                    className="glass-card rounded-2xl transition-all duration-300"
                    style={{
                      background: 'rgba(20, 27, 38, 0.85)',
                      border: '1px solid #273140'
                    }}
                  >
                    {/* Card Header */}
                    <div
                      className="p-6 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      onClick={() => toggleExpand(item.id)}
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-heading font-bold text-xl text-[#F5F7FA]">
                            {item.position}
                          </span>
                          <span
                            className="badge-cyan text-[11px] py-0.5 px-2.5"
                          >
                            {item.type}
                          </span>
                          {isRecent && (
                            <span className="badge-accent text-[11px] py-0.5 px-2.5">
                              MOST RECENT
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-[#A0AAB8]">
                          <div className="flex items-center gap-1.5 text-[#00F5A0]">
                            <Building2 className="w-3.5 h-3.5" />
                            <span>{item.company}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[#64748B]">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>{item.duration}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          className="p-2 rounded-lg text-[#A0AAB8] hover:text-[#00F5A0] bg-slate-800/60 border border-[#273140] transition-colors"
                          aria-label="Toggle details"
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Expandable Body */}
                    {isExpanded && (
                      <div className="px-6 pb-6 pt-2 border-t border-[#273140]/80 space-y-4">
                        <p className="text-sm sm:text-base text-[#F5F7FA] leading-relaxed">
                          "{item.description}"
                        </p>

                        <div>
                          <div className="text-xs font-mono uppercase tracking-wider text-[#64748B] mb-2.5">
                            Key Areas & Technologies:
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {item.keyAreas.map((area) => (
                              <div
                                key={area}
                                className="badge-tech flex items-center gap-1.5 py-1 px-3 text-xs"
                              >
                                <CheckCircle2 className="w-3 h-3 text-[#00F5A0]" />
                                <span>{area}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                  </div>

                </div>
              );
            })}
          </div>

        </div>

      </div>
    </section>
  );
}
