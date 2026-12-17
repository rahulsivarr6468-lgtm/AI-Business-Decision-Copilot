import React from 'react';
import { Cpu, Sparkles, Code2, MapPin, Mail, Phone, GraduationCap, CheckCircle } from 'lucide-react';
import { personalInfo } from '../../data/portfolioData';

export default function About() {
  const { about, location, email, phone } = personalInfo;

  const iconMap = {
    Cpu: <Cpu className="w-6 h-6 text-[#00F5A0]" />,
    Sparkles: <Sparkles className="w-6 h-6 text-[#00C8FF]" />,
    Code2: <Code2 className="w-6 h-6 text-[#00F5A0]" />
  };

  return (
    <section
      id="about"
      className="py-24 relative"
      style={{
        background: 'linear-gradient(to bottom, #080B10, #111722, #080B10)'
      }}
    >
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
            <span>PROFILE & PHILOSOPHY</span>
          </div>
          <h2 className="font-heading font-bold text-3xl sm:text-4xl text-[#F5F7FA] mb-4">
            {about.heading}
          </h2>
          <div
            className="w-16 h-1 mx-auto rounded-full"
            style={{
              background: 'linear-gradient(to right, #00F5A0, #00C8FF)'
            }}
          />
        </div>

        {/* Narrative & Bio Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start mb-16">

          {/* Main Story Content */}
          <div className="lg:col-span-8 space-y-5 text-base sm:text-lg text-[#A0AAB8] leading-relaxed">
            {about.paragraphs.map((p, idx) => (
              <p
                key={idx}
                className="p-4 rounded-xl transition-all duration-200"
                style={{
                  background: 'rgba(20, 27, 38, 0.5)',
                  border: '1px solid rgba(39, 49, 64, 0.7)'
                }}
              >
                {p}
              </p>
            ))}
          </div>

          {/* Quick Info Sidebar */}
          <div className="lg:col-span-4">
            <div
              className="glass-card p-6 rounded-2xl space-y-5"
              style={{
                background: 'rgba(20, 27, 38, 0.8)',
                border: '1px solid #273140'
              }}
            >
              <h3 className="font-heading font-semibold text-lg text-[#F5F7FA] pb-3 border-b border-[#273140] flex items-center justify-between">
                <span>Core Profile</span>
                <span className="font-mono text-xs text-[#00F5A0]">VERIFIED</span>
              </h3>

              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-slate-800/80 border border-slate-700 text-[#00F5A0]">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-mono text-[#64748B]">Location</div>
                    <div className="text-sm font-medium text-[#F5F7FA]">{location}</div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-slate-800/80 border border-slate-700 text-[#00C8FF]">
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-mono text-[#64748B]">Institution</div>
                    <div className="text-sm font-medium text-[#F5F7FA]">
                      KPR Institute of Engg & Tech
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-slate-800/80 border border-slate-700 text-[#00F5A0]">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="overflow-hidden">
                    <div className="text-xs font-mono text-[#64748B]">Email</div>
                    <a
                      href={`mailto:${email}`}
                      className="text-sm font-medium text-[#00C8FF] hover:underline truncate block"
                    >
                      {email}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-slate-800/80 border border-slate-700 text-[#00F5A0]">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-mono text-[#64748B]">Phone</div>
                    <div className="text-sm font-medium text-[#F5F7FA]">{phone}</div>
                  </div>
                </div>
              </div>

              <div
                className="pt-4 border-t border-[#273140] flex items-center gap-2 font-mono text-xs text-[#00F5A0]"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Open to Engineering Opportunities</span>
              </div>
            </div>
          </div>

        </div>

        {/* Three Highlight Cards (Required) */}
        <div>
          <div className="mb-6">
            <h3 className="font-heading font-semibold text-xl text-[#F5F7FA]">
              Strategic Focus Areas
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {about.highlights.map((card) => (
              <div
                key={card.id}
                className="glass-card p-6 rounded-2xl flex flex-col justify-between group"
                style={{
                  background: 'rgba(20, 27, 38, 0.7)',
                  border: '1px solid #273140'
                }}
              >
                <div>
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center mb-5 transition-transform duration-300 group-hover:scale-110"
                    style={{
                      background: 'rgba(8, 11, 16, 0.8)',
                      border: '1px solid rgba(0, 245, 160, 0.3)'
                    }}
                  >
                    {iconMap[card.icon]}
                  </div>
                  <h4 className="font-heading font-bold text-lg text-[#F5F7FA] mb-2.5">
                    {card.title}
                  </h4>
                  <p className="text-sm text-[#A0AAB8] leading-relaxed">
                    {card.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between">
                  <span className="font-mono text-xs text-[#64748B]">Core Pillar</span>
                  <span className="w-2 h-2 rounded-full bg-[#00F5A0] group-hover:scale-150 transition-all" />
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
