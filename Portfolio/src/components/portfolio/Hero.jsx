import React, { useState, useEffect } from 'react';
import {
  Download,
  ArrowRight,
  Sparkles,
  Github,
  Linkedin,
  Mail,
  Phone,
  Terminal,
  Cpu,
  Brain,
  Layers,
  Code2
} from 'lucide-react';
import { personalInfo } from '../../data/portfolioData';

export default function Hero() {
  const { roles, hero } = personalInfo;
  const [roleIndex, setRoleIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  // Smooth typewriter effect for roles
  useEffect(() => {
    const currentRole = roles[roleIndex];
    const typingSpeed = isDeleting ? 40 : 80;
    const pauseDelay = 2200;

    let timer;

    if (!isDeleting && displayedText === currentRole) {
      timer = setTimeout(() => setIsDeleting(true), pauseDelay);
    } else if (isDeleting && displayedText === '') {
      setIsDeleting(false);
      setRoleIndex((prev) => (prev + 1) % roles.length);
    } else {
      timer = setTimeout(() => {
        setDisplayedText(
          currentRole.substring(
            0,
            displayedText.length + (isDeleting ? -1 : 1)
          )
        );
      }, typingSpeed);
    }

    return () => clearTimeout(timer);
  }, [displayedText, isDeleting, roleIndex, roles]);

  return (
    <section
      id="home"
      className="relative min-h-screen flex items-center pt-28 pb-16 overflow-hidden cyber-grid"
      style={{
        background: 'radial-gradient(ellipse at 50% 20%, #111722 0%, #080B10 100%)'
      }}
    >
      {/* Ambient Lighting Orbs */}
      <div
        className="radial-ambient ambient-green"
        style={{ top: '10%', left: '15%', width: '450px', height: '450px' }}
      />
      <div
        className="radial-ambient ambient-cyan"
        style={{ top: '30%', right: '10%', width: '500px', height: '500px' }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">

          {/* Left Column: Intro & Headline */}
          <div className="lg:col-span-7 flex flex-col items-start text-left">
            {/* Introductory Badge */}
            <div
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full mb-6 font-mono text-xs tracking-wider uppercase font-semibold"
              style={{
                background: 'rgba(0, 245, 160, 0.08)',
                border: '1px solid rgba(0, 245, 160, 0.3)',
                color: '#00F5A0'
              }}
            >
              <span className="w-2 h-2 rounded-full bg-[#00F5A0] animate-pulse" />
              <span>{hero.badge}</span>
            </div>

            {/* Main Heading */}
            <h1
              className="font-heading font-bold text-4xl sm:text-5xl lg:text-6xl leading-tight mb-4 tracking-tight"
              style={{ color: '#F5F7FA' }}
            >
              Building Intelligent Solutions Through{' '}
              <span className="gradient-text">AI & Innovation.</span>
            </h1>

            {/* Dynamic Animated Roles Rotator */}
            <div className="h-10 sm:h-12 flex items-center mb-6">
              <span className="font-mono text-lg sm:text-2xl text-[#A0AAB8] mr-2">
                &gt;
              </span>
              <span
                className="font-mono font-bold text-lg sm:text-2xl"
                style={{ color: '#00C8FF' }}
              >
                {displayedText}
              </span>
              <span className="cursor-blink" />
            </div>

            {/* Supporting Description */}
            <p
              className="text-base sm:text-lg leading-relaxed mb-8 max-w-2xl"
              style={{ color: '#A0AAB8' }}
            >
              {hero.description}
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap items-center gap-4 mb-10 w-full sm:w-auto">
              <a href="#projects" className="btn-primary">
                <span>{hero.primaryCta}</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href={personalInfo.resumeUrl}
                download={personalInfo.resumeFilename}
                className="btn-secondary"
              >
                <Download className="w-4 h-4 text-[#00F5A0]" />
                <span>{hero.secondaryCta}</span>
              </a>
              <a href="#contact" className="btn-secondary">
                <span>{hero.tertiaryCta}</span>
              </a>
            </div>

            {/* Quick Contact & Social Handles */}
            <div
              className="flex items-center gap-4 pt-6 border-t w-full"
              style={{ borderColor: 'rgba(39, 49, 64, 0.7)' }}
            >
              <span className="font-mono text-xs uppercase tracking-wider text-[#64748B]">
                Connect:
              </span>
              <div className="flex items-center gap-3">
                <a
                  href={personalInfo.github}
                  target="_blank"
                  rel="noreferrer"
                  className="w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-200"
                  style={{
                    background: 'rgba(20, 27, 38, 0.8)',
                    border: '1px solid #273140',
                    color: '#A0AAB8'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = '#00F5A0';
                    e.currentTarget.style.borderColor = '#00F5A0';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = '#A0AAB8';
                    e.currentTarget.style.borderColor = '#273140';
                  }}
                  aria-label="GitHub Profile"
                >
                  <Github className="w-4 h-4" />
                </a>
                <a
                  href={personalInfo.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-200"
                  style={{
                    background: 'rgba(20, 27, 38, 0.8)',
                    border: '1px solid #273140',
                    color: '#A0AAB8'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = '#00C8FF';
                    e.currentTarget.style.borderColor = '#00C8FF';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = '#A0AAB8';
                    e.currentTarget.style.borderColor = '#273140';
                  }}
                  aria-label="LinkedIn Profile"
                >
                  <Linkedin className="w-4 h-4" />
                </a>
                <a
                  href={`mailto:${personalInfo.email}`}
                  className="w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-200"
                  style={{
                    background: 'rgba(20, 27, 38, 0.8)',
                    border: '1px solid #273140',
                    color: '#A0AAB8'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = '#00F5A0';
                    e.currentTarget.style.borderColor = '#00F5A0';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = '#A0AAB8';
                    e.currentTarget.style.borderColor = '#273140';
                  }}
                  aria-label="Email Me"
                >
                  <Mail className="w-4 h-4" />
                </a>
                <a
                  href={`tel:${personalInfo.phone}`}
                  className="w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-200"
                  style={{
                    background: 'rgba(20, 27, 38, 0.8)',
                    border: '1px solid #273140',
                    color: '#A0AAB8'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = '#00F5A0';
                    e.currentTarget.style.borderColor = '#00F5A0';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = '#A0AAB8';
                    e.currentTarget.style.borderColor = '#273140';
                  }}
                  aria-label="Call Me"
                >
                  <Phone className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>

          {/* Right Column: AI Engineer Profile Card & Graphic Placeholder */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-full max-w-md">
              {/* Outer Glowing Border Card */}
              <div
                className="relative rounded-2xl p-6 transition-all duration-500 overflow-hidden"
                style={{
                  background: 'linear-gradient(145deg, #141B26 0%, #111722 100%)',
                  border: '1px solid #273140',
                  boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.7)'
                }}
              >
                {/* Status Indicator */}
                <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#273140]">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#00F5A0] animate-ping" />
                    <span className="font-mono text-xs text-[#00F5A0] font-semibold">
                      ENGINEER STATUS: ACTIVE
                    </span>
                  </div>
                  <span className="font-mono text-xs text-[#64748B]">
                    TIRUPPUR, TN, IN
                  </span>
                </div>

                {/* Profile Placeholder Avatar with High-Tech Aura */}
                <div className="relative flex justify-center mb-6">
                  <div
                    className="w-44 h-44 rounded-2xl flex flex-col items-center justify-center relative overflow-hidden transition-all duration-500"
                    style={{
                      background: 'radial-gradient(circle at 50% 40%, #1A2434 0%, #0F1622 100%)',
                      border: '2px solid rgba(0, 245, 160, 0.4)',
                      boxShadow: '0 0 35px rgba(0, 245, 160, 0.15)'
                    }}
                  >
                    {/* Futuristic Grid inside avatar frame */}
                    <div className="absolute inset-0 cyber-grid opacity-30" />

                    <Brain className="w-16 h-16 text-[#00F5A0] mb-2 animate-pulse" />
                    <span className="font-heading font-bold text-lg text-[#F5F7FA]">
                      RAHUL S
                    </span>
                    <span className="font-mono text-[10px] text-[#00C8FF] uppercase tracking-wider">
                      AI/ML Specialist
                    </span>
                  </div>

                  {/* Floating Tech Badges */}
                  <div
                    className="absolute -top-3 -right-2 px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-xs font-mono font-medium shadow-lg"
                    style={{
                      background: 'rgba(20, 27, 38, 0.95)',
                      border: '1px solid rgba(0, 200, 255, 0.4)',
                      color: '#00C8FF',
                      backdropFilter: 'blur(8px)'
                    }}
                  >
                    <Cpu className="w-3.5 h-3.5" />
                    <span>XGBoost ML</span>
                  </div>

                  <div
                    className="absolute -bottom-3 -left-2 px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-xs font-mono font-medium shadow-lg"
                    style={{
                      background: 'rgba(20, 27, 38, 0.95)',
                      border: '1px solid rgba(0, 245, 160, 0.4)',
                      color: '#00F5A0',
                      backdropFilter: 'blur(8px)'
                    }}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Generative AI</span>
                  </div>
                </div>

                {/* Profile Meta Cards */}
                <div className="space-y-2.5">
                  <div
                    className="p-3 rounded-lg flex items-center justify-between"
                    style={{ background: 'rgba(8, 11, 16, 0.6)', border: '1px solid #273140' }}
                  >
                    <div className="flex items-center gap-2.5">
                      <Code2 className="w-4 h-4 text-[#00F5A0]" />
                      <span className="text-xs text-[#A0AAB8]">Specialization</span>
                    </div>
                    <span className="text-xs font-mono font-medium text-[#F5F7FA]">
                      AI/ML & LLM Systems
                    </span>
                  </div>

                  <div
                    className="p-3 rounded-lg flex items-center justify-between"
                    style={{ background: 'rgba(8, 11, 16, 0.6)', border: '1px solid #273140' }}
                  >
                    <div className="flex items-center gap-2.5">
                      <Layers className="w-4 h-4 text-[#00C8FF]" />
                      <span className="text-xs text-[#A0AAB8]">Education</span>
                    </div>
                    <span className="text-xs font-mono font-medium text-[#F5F7FA]">
                      B.Tech AI & Data Science
                    </span>
                  </div>

                  <div
                    className="p-3 rounded-lg flex items-center justify-between"
                    style={{ background: 'rgba(8, 11, 16, 0.6)', border: '1px solid #273140' }}
                  >
                    <div className="flex items-center gap-2.5">
                      <Terminal className="w-4 h-4 text-[#00F5A0]" />
                      <span className="text-xs text-[#A0AAB8]">Flagship System</span>
                    </div>
                    <span className="text-xs font-mono font-medium text-[#00F5A0]">
                      Enterprise Decision Copilot
                    </span>
                  </div>
                </div>

                {/* Note regarding placeholder */}
                <div className="mt-4 pt-3 border-t border-[#273140] text-center">
                  <span className="font-mono text-[10px] text-[#64748B]">
                    Production Portfolio Architecture • 2026 Edition
                  </span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
