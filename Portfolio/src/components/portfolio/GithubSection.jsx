import React, { useState, useEffect } from 'react';
import {
  Github,
  Star,
  GitFork,
  BookOpen,
  ArrowUpRight,
  RefreshCw,
  ExternalLink,
  Code2,
  AlertCircle
} from 'lucide-react';
import { personalInfo, projectShowcase } from '../../data/portfolioData';

export default function GithubSection() {
  const username = personalInfo.githubUsername || 'rahuls-ai';
  const [repos, setRepos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorStatus, setErrorStatus] = useState(null);

  // Fallback curated repositories based strictly on real verified projects
  const fallbackRepos = [
    {
      id: 101,
      name: "autonomous-enterprise-decision-intelligence",
      description: "Autonomous AI-driven enterprise decision system combining multi-horizon ML forecasting with dual-engine LLM reasoning.",
      language: "Python",
      stargazers_count: 0,
      forks_count: 0,
      html_url: personalInfo.github + "/autonomous-enterprise-decision-intelligence",
      updated_at: new Date().toISOString()
    },
    {
      id: 102,
      name: "ai-crime-document-classification",
      description: "NLP-based machine learning classification pipeline categorizing cybercrime incident records and legal text.",
      language: "Python",
      stargazers_count: 0,
      forks_count: 0,
      html_url: personalInfo.github + "/ai-crime-document-classification",
      updated_at: new Date().toISOString()
    },
    {
      id: 103,
      name: "intelligent-code-review-platform",
      description: "AI-powered AST code analysis engine predicting bug signatures and identifying code smells with remediation heuristics.",
      language: "Python",
      stargazers_count: 0,
      forks_count: 0,
      html_url: personalInfo.github + "/intelligent-code-review-platform",
      updated_at: new Date().toISOString()
    }
  ];

  const fetchRepositories = async () => {
    setLoading(true);
    setErrorStatus(null);
    try {
      // Connect to GitHub public unauthenticated REST API
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const res = await fetch(
        `https://api.github.com/users/${username}/repos?sort=updated&per_page=6`,
        {
          headers: {
            Accept: 'application/vnd.github.v3+json'
          },
          signal: controller.signal
        }
      );
      clearTimeout(timeoutId);

      if (res.status === 403 || res.status === 429) {
        setErrorStatus('GitHub API rate limit exceeded. Showing featured project repositories.');
        setRepos(fallbackRepos);
      } else if (res.status === 404) {
        setErrorStatus(`Configurable profile '${username}' active. Displaying configured repositories.`);
        setRepos(fallbackRepos);
      } else if (!res.ok) {
        throw new Error(`GitHub API error: ${res.status}`);
      } else {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setRepos(data);
        } else {
          setRepos(fallbackRepos);
        }
      }
    } catch (err) {
      setErrorStatus('Live GitHub API currently unreachable. Showing featured project repositories.');
      setRepos(fallbackRepos);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRepositories();
  }, [username]);

  return (
    <section id="github" className="py-24 relative cyber-grid" style={{ background: '#111722' }}>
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
            <Github className="w-3.5 h-3.5" />
            <span>OPEN SOURCE & CODE</span>
          </div>
          <h2 className="font-heading font-bold text-3xl sm:text-4xl text-[#F5F7FA] mb-4">
            Building, Learning & Contributing.
          </h2>
          <p className="text-base text-[#A0AAB8]">
            Direct GitHub integration streaming recent repositories, code pipelines, and experimental implementations.
          </p>
          <div
            className="w-16 h-1 mx-auto rounded-full mt-4"
            style={{
              background: 'linear-gradient(to right, #00F5A0, #00C8FF)'
            }}
          />
        </div>

        {/* Status & Refresh Banner */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8 p-4 rounded-xl bg-[#141B26] border border-[#273140]">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-[#64748B]">Source Profile:</span>
            <a
              href={personalInfo.github}
              target="_blank"
              rel="noreferrer"
              className="font-mono text-xs text-[#00F5A0] hover:underline flex items-center gap-1"
            >
              <span>@{username}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            {errorStatus && (
              <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-mono text-[#00C8FF]">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{errorStatus}</span>
              </span>
            )}
          </div>

          <button
            onClick={fetchRepositories}
            disabled={loading}
            className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-2"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#00F5A0]' : ''}`} />
            <span>{loading ? 'Fetching Repos...' : 'Sync GitHub'}</span>
          </button>
        </div>

        {/* Loading Skeletons */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="glass-card rounded-2xl p-6 border border-[#273140] animate-pulse space-y-4"
                style={{ background: '#141B26' }}
              >
                <div className="h-5 bg-slate-800 rounded w-3/4" />
                <div className="h-10 bg-slate-800/60 rounded w-full" />
                <div className="h-4 bg-slate-800/40 rounded w-1/2" />
              </div>
            ))}
          </div>
        )}

        {/* Repositories Grid */}
        {!loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {repos.map((repo) => (
              <div
                key={repo.id}
                className="glass-card rounded-2xl p-6 flex flex-col justify-between group transition-all duration-300"
                style={{
                  background: 'rgba(20, 27, 38, 0.85)',
                  border: '1px solid #273140'
                }}
              >
                <div>
                  {/* Repo Card Header */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2 text-[#00F5A0]">
                      <BookOpen className="w-4 h-4 shrink-0" />
                      <h3 className="font-heading font-bold text-base sm:text-lg text-[#F5F7FA] group-hover:text-[#00F5A0] transition-colors truncate">
                        {repo.name}
                      </h3>
                    </div>
                    <a
                      href={repo.html_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#64748B] hover:text-[#00F5A0] transition-colors"
                      aria-label="Open repository on GitHub"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  </div>

                  {/* Description */}
                  <p className="text-xs sm:text-sm text-[#A0AAB8] leading-relaxed mb-6 line-clamp-3">
                    {repo.description || "Experimental AI/ML & software engineering implementation."}
                  </p>
                </div>

                {/* Footer Metadata */}
                <div className="pt-4 border-t border-[#273140] flex items-center justify-between text-xs font-mono text-[#64748B]">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#00C8FF]" />
                    <span className="text-[#A0AAB8]">{repo.language || 'Python'}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-400" />
                      <span>{repo.stargazers_count ?? 0}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <GitFork className="w-3.5 h-3.5" />
                      <span>{repo.forks_count ?? 0}</span>
                    </div>
                  </div>
                </div>

              </div>
            ))}
          </div>
        )}

        {/* View All Button */}
        <div className="text-center">
          <a
            href={personalInfo.github}
            target="_blank"
            rel="noreferrer"
            className="btn-secondary py-3 px-6 text-sm"
          >
            <Github className="w-4 h-4 text-[#00F5A0]" />
            <span>View All Repositories on GitHub</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#64748B]" />
          </a>
        </div>

      </div>
    </section>
  );
}
