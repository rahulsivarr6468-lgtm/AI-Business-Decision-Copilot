import React from 'react';
import {
  GraduationCap,
  Calendar,
  MapPin,
  Award,
  ArrowRight,
  ShieldCheck,
  Cpu,
  ExternalLink
} from 'lucide-react';
import { educationList, certifications } from '../../data/portfolioData';

export default function Education() {
  return (
    <section id="education" className="py-24 relative" style={{ background: '#080B10' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full font-mono text-xs text-[#00C8FF] mb-3"
            style={{
              background: 'rgba(0, 200, 255, 0.08)',
              border: '1px solid rgba(0, 200, 255, 0.25)'
            }}
          >
            <span>ACADEMIC FOUNDATION & CREDENTIALS</span>
          </div>
          <h2 className="font-heading font-bold text-3xl sm:text-4xl text-[#F5F7FA] mb-4">
            Education & Certifications
          </h2>
          <p className="text-base text-[#A0AAB8]">
            Academic progression from Computer Networking infrastructure to advanced Artificial Intelligence and Data Science.
          </p>
          <div
            className="w-16 h-1 mx-auto rounded-full mt-4"
            style={{
              background: 'linear-gradient(to right, #00F5A0, #00C8FF)'
            }}
          />
        </div>

        {/* Academic Progression Highlight Banner */}
        <div
          className="mb-14 p-6 rounded-2xl border relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, rgba(20, 27, 38, 0.8) 0%, rgba(17, 23, 34, 0.9) 100%)',
            borderColor: '#273140'
          }}
        >
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  background: 'rgba(0, 245, 160, 0.1)',
                  border: '1px solid rgba(0, 245, 160, 0.3)',
                  color: '#00F5A0'
                }}
              >
                <GraduationCap className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-heading font-bold text-lg text-[#F5F7FA]">
                  Academic Progression Journey
                </h3>
                <p className="text-sm text-[#A0AAB8]">
                  From deep Computer Networking fundamentals to cutting-edge AI, Machine Learning, and Large Language Models.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 font-mono text-xs">
              <span className="px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700 text-[#A0AAB8]">
                Networking & Systems
              </span>
              <ArrowRight className="w-4 h-4 text-[#00F5A0]" />
              <span className="px-3 py-1.5 rounded-lg bg-[#00F5A0]/10 border border-[#00F5A0]/40 text-[#00F5A0] font-semibold">
                AI & Data Science
              </span>
            </div>
          </div>
        </div>

        {/* Education Timeline Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
          {educationList.map((edu) => (
            <div
              key={edu.id}
              className="glass-card rounded-2xl p-6 sm:p-8 flex flex-col justify-between"
              style={{
                background: 'rgba(20, 27, 38, 0.85)',
                border: edu.current ? '1px solid rgba(0, 245, 160, 0.4)' : '1px solid #273140',
                boxShadow: edu.current ? '0 10px 30px -10px rgba(0, 245, 160, 0.15)' : 'none'
              }}
            >
              <div>
                {/* Header */}
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span
                    className={`font-mono text-xs py-0.5 px-2.5 rounded-md ${
                      edu.current ? 'badge-accent' : 'badge-cyan'
                    }`}
                  >
                    {edu.current ? 'CURRENT DEGREE' : 'COMPLETED'}
                  </span>
                  <div className="flex items-center gap-1.5 font-mono text-xs text-[#64748B]">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{edu.duration}</span>
                  </div>
                </div>

                {/* Degree */}
                <h3 className="font-heading font-bold text-xl sm:text-2xl text-[#F5F7FA] mb-2">
                  {edu.degree}
                </h3>

                {/* Institution & Location */}
                <div className="space-y-1.5 mb-4">
                  <div className="text-base font-semibold text-[#00C8FF]">
                    {edu.institution}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-mono text-[#A0AAB8]">
                    <MapPin className="w-3.5 h-3.5 text-[#64748B]" />
                    <span>{edu.location}</span>
                  </div>
                </div>

                {/* Focus */}
                <p className="text-sm text-[#A0AAB8] leading-relaxed">
                  {edu.focus}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-[#273140] flex items-center justify-between">
                <span className="font-mono text-xs text-[#64748B]">Coimbatore, Tamil Nadu</span>
                <ShieldCheck className="w-4 h-4 text-[#00F5A0]" />
              </div>
            </div>
          ))}
        </div>

        {/* Professional Certification Section */}
        <div>
          <div className="mb-6 flex items-center justify-between">
            <h3 className="font-heading font-bold text-2xl text-[#F5F7FA]">
              Professional Certifications
            </h3>
            <span className="font-mono text-xs text-[#76b900]">NVIDIA VERIFIED</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-1 max-w-3xl mx-auto">
            {certifications.map((cert) => (
              <div
                key={cert.id}
                className="nvidia-card rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6"
              >
                <div className="flex items-start gap-4">
                  {/* NVIDIA-themed Icon */}
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0"
                    style={{
                      background: 'rgba(118, 185, 0, 0.15)',
                      border: '1px solid rgba(118, 185, 0, 0.5)',
                      color: '#76b900'
                    }}
                  >
                    <Cpu className="w-8 h-8" />
                  </div>

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="text-xs font-mono font-bold px-2.5 py-0.5 rounded"
                        style={{
                          background: 'rgba(118, 185, 0, 0.2)',
                          color: '#76b900',
                          border: '1px solid rgba(118, 185, 0, 0.4)'
                        }}
                      >
                        {cert.badge}
                      </span>
                      <span className="text-xs font-mono text-[#A0AAB8]">
                        {cert.issuer}
                      </span>
                    </div>

                    <h4 className="font-heading font-bold text-xl sm:text-2xl text-[#F5F7FA]">
                      {cert.title}
                    </h4>

                    <p className="text-sm text-[#A0AAB8] max-w-xl">
                      {cert.description}
                    </p>

                    <div className="flex flex-wrap gap-2 pt-2">
                      {cert.technologies.map((t) => (
                        <span
                          key={t}
                          className="text-xs font-mono px-2 py-0.5 rounded bg-black/40 border border-slate-700 text-[#F5F7FA]"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="sm:self-center shrink-0 w-full sm:w-auto">
                  <a
                    href="#contact"
                    className="btn-secondary w-full sm:w-auto text-xs py-2.5 px-4 flex items-center justify-center gap-2"
                    style={{
                      borderColor: 'rgba(118, 185, 0, 0.5)',
                      color: '#76b900'
                    }}
                  >
                    <Award className="w-4 h-4" />
                    <span>View Credential</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
