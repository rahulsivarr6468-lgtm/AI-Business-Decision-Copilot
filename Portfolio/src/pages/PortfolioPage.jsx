import React from 'react';
import Navbar from '../components/portfolio/Navbar';
import Hero from '../components/portfolio/Hero';
import About from '../components/portfolio/About';
import Skills from '../components/portfolio/Skills';
import Experience from '../components/portfolio/Experience';
import Projects from '../components/portfolio/Projects';
import Education from '../components/portfolio/Education';
import GithubSection from '../components/portfolio/GithubSection';
import Contact from '../components/portfolio/Contact';
import Footer from '../components/portfolio/Footer';

export default function PortfolioPage({ onOpenDemo }) {
  return (
    <div className="min-h-screen bg-[#080B10] text-[#F5F7FA]">
      {/* Sticky Navigation */}
      <Navbar onOpenDemo={onOpenDemo} />

      {/* Main Portfolio Sections */}
      <main>
        {/* Hero Section */}
        <Hero />

        {/* About Me Section */}
        <About />

        {/* Technical Expertise (Skills) Section */}
        <Skills />

        {/* Experience Timeline Section */}
        <Experience />

        {/* Projects Bento Grid Section */}
        <Projects onOpenDemo={onOpenDemo} />

        {/* Education & Certifications Section */}
        <Education />

        {/* Dedicated GitHub Section */}
        <GithubSection />

        {/* Contact Section */}
        <Contact />
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
