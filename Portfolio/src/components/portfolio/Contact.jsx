import React, { useState } from 'react';
import {
  Mail,
  Phone,
  MapPin,
  Send,
  Download,
  Github,
  Linkedin,
  CheckCircle,
  Copy,
  ExternalLink,
  MessageSquare
} from 'lucide-react';
import { personalInfo } from '../../data/portfolioData';

export default function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  const [submitted, setSubmitted] = useState(false);
  const [copiedField, setCopiedField] = useState(null);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleCopy = (text, field) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2500);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) return;

    // Direct mailto generation as primary secure fallback without leaking secret keys
    const mailtoUrl = `mailto:${personalInfo.email}?subject=${encodeURIComponent(
      formData.subject || `Portfolio Inquiry from ${formData.name}`
    )}&body=${encodeURIComponent(
      `Name: ${formData.name}\nEmail: ${formData.email}\n\nMessage:\n${formData.message}`
    )}`;

    window.open(mailtoUrl, '_blank');
    setSubmitted(true);
  };

  return (
    <section id="contact" className="py-24 relative" style={{ background: '#080B10' }}>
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
            <MessageSquare className="w-3.5 h-3.5" />
            <span>COMMUNICATION CHANNEL</span>
          </div>
          <h2 className="font-heading font-bold text-3xl sm:text-4xl text-[#F5F7FA] mb-4">
            Let's Connect & Collaborate
          </h2>
          <p className="text-base text-[#A0AAB8]">
            Reach out for AI/ML engineering roles, generative AI projects, technical discussions, or consulting opportunities.
          </p>
          <div
            className="w-16 h-1 mx-auto rounded-full mt-4"
            style={{
              background: 'linear-gradient(to right, #00F5A0, #00C8FF)'
            }}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">

          {/* Left Column: Direct Contact Details & Resume Download */}
          <div className="lg:col-span-5 space-y-6">
            <div
              className="glass-card p-6 sm:p-8 rounded-2xl space-y-6"
              style={{
                background: 'rgba(20, 27, 38, 0.85)',
                border: '1px solid #273140'
              }}
            >
              <div>
                <h3 className="font-heading font-bold text-xl text-[#F5F7FA] mb-2">
                  Direct Contact Information
                </h3>
                <p className="text-xs sm:text-sm text-[#A0AAB8]">
                  Feel free to get in touch directly via email, phone, or professional networks.
                </p>
              </div>

              <div className="space-y-4">
                {/* Email Card */}
                <div
                  className="p-4 rounded-xl flex items-center justify-between group transition-all"
                  style={{ background: '#111722', border: '1px solid #273140' }}
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="p-2.5 rounded-lg bg-slate-800 text-[#00F5A0] shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="overflow-hidden">
                      <div className="text-[11px] font-mono text-[#64748B]">Email Address</div>
                      <a
                        href={`mailto:${personalInfo.email}`}
                        className="text-xs sm:text-sm font-mono text-[#F5F7FA] hover:text-[#00F5A0] truncate block"
                      >
                        {personalInfo.email}
                      </a>
                    </div>
                  </div>
                  <button
                    onClick={() => handleCopy(personalInfo.email, 'email')}
                    className="p-2 rounded-lg text-[#64748B] hover:text-[#00F5A0] transition-colors"
                    title="Copy Email"
                  >
                    {copiedField === 'email' ? (
                      <CheckCircle className="w-4 h-4 text-[#00F5A0]" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Phone Card */}
                <div
                  className="p-4 rounded-xl flex items-center justify-between group transition-all"
                  style={{ background: '#111722', border: '1px solid #273140' }}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-lg bg-slate-800 text-[#00C8FF] shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-[11px] font-mono text-[#64748B]">Phone Number</div>
                      <a
                        href={`tel:${personalInfo.phone}`}
                        className="text-xs sm:text-sm font-mono text-[#F5F7FA] hover:text-[#00C8FF]"
                      >
                        +91 {personalInfo.phone}
                      </a>
                    </div>
                  </div>
                  <button
                    onClick={() => handleCopy(personalInfo.phone, 'phone')}
                    className="p-2 rounded-lg text-[#64748B] hover:text-[#00C8FF] transition-colors"
                    title="Copy Phone"
                  >
                    {copiedField === 'phone' ? (
                      <CheckCircle className="w-4 h-4 text-[#00C8FF]" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Location Card */}
                <div
                  className="p-4 rounded-xl flex items-center gap-3"
                  style={{ background: '#111722', border: '1px solid #273140' }}
                >
                  <div className="p-2.5 rounded-lg bg-slate-800 text-[#00F5A0] shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-mono text-[#64748B]">Primary Location</div>
                    <div className="text-xs sm:text-sm text-[#F5F7FA] font-medium">
                      {personalInfo.location}
                    </div>
                  </div>
                </div>
              </div>

              {/* Social Channels */}
              <div className="pt-4 border-t border-[#273140]">
                <div className="text-xs font-mono uppercase text-[#64748B] mb-3">
                  Professional Profiles:
                </div>
                <div className="flex items-center gap-3">
                  <a
                    href={personalInfo.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary text-xs py-2 px-3.5 flex-1 flex items-center justify-center gap-2"
                  >
                    <Linkedin className="w-4 h-4 text-[#00C8FF]" />
                    <span>LinkedIn</span>
                  </a>
                  <a
                    href={personalInfo.github}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary text-xs py-2 px-3.5 flex-1 flex items-center justify-center gap-2"
                  >
                    <Github className="w-4 h-4 text-[#00F5A0]" />
                    <span>GitHub</span>
                  </a>
                </div>
              </div>

              {/* Functional Resume Download Box */}
              <div
                className="p-5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                style={{
                  background: 'linear-gradient(135deg, rgba(0, 245, 160, 0.08) 0%, rgba(0, 200, 255, 0.08) 100%)',
                  borderColor: 'rgba(0, 245, 160, 0.3)'
                }}
              >
                <div>
                  <div className="font-heading font-bold text-sm text-[#F5F7FA]">
                    Official Resume
                  </div>
                  <div className="font-mono text-xs text-[#00F5A0]">
                    Rahul_S_Resume.pdf
                  </div>
                </div>
                <a
                  href={personalInfo.resumeUrl}
                  download={personalInfo.resumeFilename}
                  className="btn-primary text-xs py-2 px-4 whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Resume</span>
                </a>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Message Form */}
          <div className="lg:col-span-7">
            <div
              className="glass-card p-6 sm:p-8 rounded-2xl"
              style={{
                background: 'rgba(20, 27, 38, 0.85)',
                border: '1px solid #273140'
              }}
            >
              <h3 className="font-heading font-bold text-xl text-[#F5F7FA] mb-2">
                Send a Message
              </h3>
              <p className="text-xs sm:text-sm text-[#A0AAB8] mb-6">
                Submit the form below to dispatch an email inquiry directly.
              </p>

              {submitted ? (
                <div
                  className="p-6 rounded-xl border text-center space-y-3"
                  style={{
                    background: 'rgba(0, 245, 160, 0.05)',
                    borderColor: 'rgba(0, 245, 160, 0.3)'
                  }}
                >
                  <CheckCircle className="w-10 h-10 text-[#00F5A0] mx-auto animate-bounce" />
                  <h4 className="font-heading font-bold text-lg text-[#F5F7FA]">
                    Message Prepared & Dispatched!
                  </h4>
                  <p className="text-xs sm:text-sm text-[#A0AAB8]">
                    Your email client has been launched with your inquiry. Thank you for connecting!
                  </p>
                  <button
                    onClick={() => {
                      setSubmitted(false);
                      setFormData({ name: '', email: '', subject: '', message: '' });
                    }}
                    className="btn-secondary text-xs py-2 px-4 mt-2"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-mono text-[#A0AAB8] mb-1.5">
                        Your Name *
                      </label>
                      <input
                        type="text"
                        name="name"
                        required
                        value={formData.name}
                        onChange={handleChange}
                        placeholder="John Doe"
                        className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[#111722] border border-[#273140] text-[#F5F7FA] focus:outline-none focus:border-[#00F5A0] transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-[#A0AAB8] mb-1.5">
                        Your Email *
                      </label>
                      <input
                        type="email"
                        name="email"
                        required
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="john@example.com"
                        className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[#111722] border border-[#273140] text-[#F5F7FA] focus:outline-none focus:border-[#00F5A0] transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-[#A0AAB8] mb-1.5">
                      Subject
                    </label>
                    <input
                      type="text"
                      name="subject"
                      value={formData.subject}
                      onChange={handleChange}
                      placeholder="Opportunity / Collaboration Inquiry"
                      className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[#111722] border border-[#273140] text-[#F5F7FA] focus:outline-none focus:border-[#00F5A0] transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-[#A0AAB8] mb-1.5">
                      Message *
                    </label>
                    <textarea
                      name="message"
                      rows={5}
                      required
                      value={formData.message}
                      onChange={handleChange}
                      placeholder="Discussing an engineering opportunity or project details..."
                      className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-[#111722] border border-[#273140] text-[#F5F7FA] focus:outline-none focus:border-[#00F5A0] transition-colors resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn-primary w-full py-3 text-sm flex items-center justify-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    <span>Send Message Directly</span>
                  </button>
                </form>
              )}
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
