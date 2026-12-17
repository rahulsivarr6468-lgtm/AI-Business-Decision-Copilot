import React, { useState, useEffect } from 'react';
import { Download, Menu, X, Terminal, ArrowUpRight } from 'lucide-react';
import { personalInfo } from '../../data/portfolioData';

export default function Navbar({ onOpenDemo }) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');

  const navItems = [
    { label: 'Home', href: '#home' },
    { label: 'About', href: '#about' },
    { label: 'Skills', href: '#skills' },
    { label: 'Experience', href: '#experience' },
    { label: 'Projects', href: '#projects' },
    { label: 'Education', href: '#education' },
    { label: 'Contact', href: '#contact' },
  ];

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 40) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }

      // Determine active section
      const sections = navItems.map(item => item.href.substring(1));
      const scrollPosition = window.scrollY + 120;

      for (let i = sections.length - 1; i >= 0; i--) {
        const el = document.getElementById(sections[i]);
        if (el && el.offsetTop <= scrollPosition) {
          setActiveSection(sections[i]);
          break;
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'glass-nav py-3.5 shadow-lg shadow-black/40'
          : 'bg-transparent py-5'
      }`}
      style={{
        borderBottom: isScrolled ? '1px solid #273140' : '1px solid transparent'
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <a
            href="#home"
            className="flex items-center gap-2 group text-decoration-none"
            style={{ textDecoration: 'none' }}
          >
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center font-mono font-bold text-sm transition-all duration-300"
              style={{
                background: 'linear-gradient(135deg, rgba(0, 245, 160, 0.15) 0%, rgba(0, 200, 255, 0.15) 100%)',
                border: '1px solid rgba(0, 245, 160, 0.4)',
                color: '#00F5A0'
              }}
            >
              R
            </div>
            <span
              className="font-heading font-bold text-lg tracking-wider"
              style={{ color: '#F5F7FA' }}
            >
              RAHUL<span style={{ color: '#00F5A0' }}>.S</span>
            </span>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1.5 lg:gap-2">
            {navItems.map((item) => {
              const isActive = activeSection === item.href.substring(1);
              return (
                <a
                  key={item.label}
                  href={item.href}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'text-accent font-semibold'
                      : 'text-secondary hover:text-white hover:bg-slate-800/40'
                  }`}
                  style={{
                    color: isActive ? '#00F5A0' : '#A0AAB8',
                    backgroundColor: isActive ? 'rgba(0, 245, 160, 0.08)' : 'transparent',
                    border: isActive ? '1px solid rgba(0, 245, 160, 0.25)' : '1px solid transparent',
                    textDecoration: 'none'
                  }}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Right Action: Download Resume Button */}
          <div className="hidden md:flex items-center gap-3">
            {onOpenDemo && (
              <button
                onClick={onOpenDemo}
                className="btn-cyan text-xs py-2 px-3.5"
                title="Launch Enterprise Decision Copilot Demo"
                style={{ fontSize: '0.8rem', padding: '8px 14px' }}
              >
                <span>Live Copilot</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
            <a
              href={personalInfo.resumeUrl}
              download={personalInfo.resumeFilename}
              className="btn-primary text-xs py-2 px-4"
              style={{ fontSize: '0.85rem', padding: '9px 16px' }}
            >
              <Download className="w-4 h-4" />
              <span>Download Resume</span>
            </a>
          </div>

          {/* Mobile Menu Toggle Button */}
          <div className="md:hidden flex items-center gap-2">
            <a
              href={personalInfo.resumeUrl}
              download={personalInfo.resumeFilename}
              className="btn-primary p-2"
              style={{ padding: '8px 10px', fontSize: '0.75rem' }}
              aria-label="Download Resume"
            >
              <Download className="w-4 h-4" />
            </a>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-secondary hover:text-white"
              style={{
                background: 'rgba(20, 27, 38, 0.8)',
                border: '1px solid #273140',
                color: '#F5F7FA'
              }}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="md:hidden px-4 pt-3 pb-6 border-b transition-all duration-300"
          style={{
            background: 'rgba(8, 11, 16, 0.98)',
            borderColor: '#273140',
            backdropFilter: 'blur(20px)'
          }}
        >
          <div className="flex flex-col gap-2">
            {navItems.map((item) => {
              const isActive = activeSection === item.href.substring(1);
              return (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-4 py-2.5 rounded-lg text-base font-medium transition-all"
                  style={{
                    color: isActive ? '#00F5A0' : '#F5F7FA',
                    background: isActive ? 'rgba(0, 245, 160, 0.1)' : 'transparent',
                    border: isActive ? '1px solid rgba(0, 245, 160, 0.3)' : 'none',
                    textDecoration: 'none'
                  }}
                >
                  {item.label}
                </a>
              );
            })}
            <div className="pt-3 mt-2 border-t border-slate-800 flex flex-col gap-2">
              {onOpenDemo && (
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenDemo();
                  }}
                  className="btn-cyan w-full text-center py-2.5"
                >
                  <span>Launch Live Copilot Demo</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              )}
              <a
                href={personalInfo.resumeUrl}
                download={personalInfo.resumeFilename}
                className="btn-primary w-full text-center py-2.5"
                style={{ textDecoration: 'none' }}
              >
                <Download className="w-4 h-4" />
                <span>Download Resume</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
