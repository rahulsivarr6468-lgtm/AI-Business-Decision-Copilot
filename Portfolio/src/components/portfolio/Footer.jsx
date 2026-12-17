import React from 'react';
import { Download, ArrowUp, Github, Linkedin, Mail, Heart, Sparkles } from 'lucide-react';
import { personalInfo } from '../../data/portfolioData';

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer
      className="py-12 border-t border-[#273140] relative"
      style={{ background: '#080B10' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-[#273140]">

          {/* Brand */}
          <div className="flex flex-col items-center md:items-start text-center md:text-left">
            <a href="#home" className="flex items-center gap-2 mb-2" style={{ textDecoration: 'none' }}>
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center font-mono font-bold text-xs"
                style={{
                  background: 'linear-gradient(135deg, rgba(0, 245, 160, 0.2) 0%, rgba(0, 200, 255, 0.2) 100%)',
                  border: '1px solid rgba(0, 245, 160, 0.4)',
                  color: '#00F5A0'
                }}
              >
                R
              </div>
              <span className="font-heading font-bold text-lg text-[#F5F7FA]">
                RAHUL<span className="text-[#00F5A0]">.S</span>
              </span>
            </a>
            <p className="text-xs font-mono text-[#64748B]">
              AI/ML Engineer • Generative AI Developer • Software Developer
            </p>
          </div>

          {/* Quick Nav Links */}
          <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-mono text-[#A0AAB8]">
            <a href="#home" className="hover:text-[#00F5A0] transition-colors" style={{ textDecoration: 'none' }}>Home</a>
            <a href="#about" className="hover:text-[#00F5A0] transition-colors" style={{ textDecoration: 'none' }}>About</a>
            <a href="#skills" className="hover:text-[#00F5A0] transition-colors" style={{ textDecoration: 'none' }}>Skills</a>
            <a href="#experience" className="hover:text-[#00F5A0] transition-colors" style={{ textDecoration: 'none' }}>Experience</a>
            <a href="#projects" className="hover:text-[#00F5A0] transition-colors" style={{ textDecoration: 'none' }}>Projects</a>
            <a href="#education" className="hover:text-[#00F5A0] transition-colors" style={{ textDecoration: 'none' }}>Education</a>
            <a href="#contact" className="hover:text-[#00F5A0] transition-colors" style={{ textDecoration: 'none' }}>Contact</a>
          </div>

          {/* Action: Resume & Scroll to Top */}
          <div className="flex items-center gap-3">
            <a
              href={personalInfo.resumeUrl}
              download={personalInfo.resumeFilename}
              className="btn-secondary text-xs py-2 px-3 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-[#00F5A0]" />
              <span>Resume PDF</span>
            </a>

            <button
              onClick={scrollToTop}
              className="p-2 rounded-lg bg-slate-800 text-[#A0AAB8] hover:text-[#00F5A0] border border-[#273140] transition-colors"
              aria-label="Scroll back to top"
              title="Scroll to Top"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-[#64748B]">
          <div>
            © {new Date().getFullYear()} Rahul S. All rights reserved.
          </div>
          <div className="flex items-center gap-1.5">
            <span>Engineered with precision for AI/ML innovation</span>
            <Sparkles className="w-3.5 h-3.5 text-[#00F5A0]" />
          </div>
        </div>

      </div>
    </footer>
  );
}
