import React from 'react';
import { LSRWProvider, useLSRW } from './context/LSRWContext';
import { PracticeProvider } from './context/PracticeContext';
import Header from './components/Header';
import Landing from './sections/Landing';
import SectionManager from './sections/SectionManager';
import Report from './sections/Report';
import { Bot } from 'lucide-react';

import Sidebar from './components/Sidebar';
import TopNav from './components/TopNav';
import Profile from './sections/Profile';
import History from './sections/History';
import Dashboard from './sections/Dashboard';
import Analytics from './sections/Analytics';
import Settings from './sections/Settings';
import SkillsLibrary from './sections/SkillsLibrary';
import Badges from './sections/Badges';
import Certificates from './sections/Certificates';
import './LSRW.css';

const AssessmentContent = () => {
  const { state, setCurrentTab, startTest } = useLSRW();
  const currentTab = state.currentTab;

  const tabs = [
    { id: 'dashboard', label: 'Overview', icon: '📊' },
    { id: 'assessments', label: 'Take Test', icon: '📝' },
    { id: 'history', label: 'History', icon: '🕒' },
    { id: 'analytics', label: 'Insights', icon: '📈' },
    { id: 'skills', label: 'Practice', icon: '🎯' },
  ];

  let mainContent;
  
  if (currentTab === 'dashboard') {
    mainContent = <Dashboard />;
  } else if (currentTab === 'analytics') {
    mainContent = <Analytics />;
  } else if (currentTab === 'profile') {
    mainContent = <Profile />;
  } else if (currentTab === 'history') {
    mainContent = <History />;
  } else if (currentTab === 'settings') {
    mainContent = <Settings />;
  } else if (currentTab === 'skills') {
    mainContent = <SkillsLibrary />;
  } else if (currentTab === 'badges') {
    mainContent = <Badges />;
  } else if (currentTab === 'certificates') {
    mainContent = <Certificates />;
  } else if (currentTab === 'assessments') {
    if (state.completed) {
      mainContent = <Report />;
    } else if (state.currentSectionIndex === -1) {
      mainContent = (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '50vh', textAlign: 'center' }}>
          <div style={{ background: 'var(--accent)', padding: '1.5rem', borderRadius: '50%', marginBottom: '2rem' }}>
            <Bot size={48} color="#fff" />
          </div>
          <h2 style={{ fontSize: '2rem', marginBottom: '1rem', color: 'var(--primary-900)' }}>Ready for your English Assessment?</h2>
          <p style={{ color: 'var(--text-muted)', maxWidth: '500px', marginBottom: '2rem', fontSize: '1.1rem' }}>
            This test evaluates your Listening, Speaking, Reading, and Writing skills.
          </p>
          <button 
            onClick={() => startTest("Candidate")}
            style={{ padding: '1rem 2rem', fontSize: '1.1rem', fontWeight: 800, borderRadius: 'var(--radius-lg)', background: 'var(--accent)', color: '#fff', border: 'none', cursor: 'pointer', boxShadow: '0 8px 20px rgba(37, 99, 235, 0.3)' }}
          >
            Start Assessment Now
          </button>
        </div>
      );
    } else {
      mainContent = (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <Header />
          <div style={{ flex: 1, marginTop: '1rem', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
            <SectionManager />
          </div>
        </div>
      );
    }
  } else {
    mainContent = <Dashboard />;
  }

  return (
    <div className="lsrw-module-container" style={{ padding: '20px' }}>
      {/* Horizontal Sub-Navigation */}
      <div className="lsrw-sub-nav" style={{ 
        display: 'flex', 
        gap: '8px', 
        marginBottom: '32px', 
        background: 'rgba(255,255,255,0.5)', 
        padding: '8px', 
        borderRadius: '16px',
        border: '1px solid rgba(0,0,0,0.05)',
        backdropFilter: 'blur(10px)',
        width: 'fit-content'
      }}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setCurrentTab(tab.id)}
            style={{
              padding: '10px 20px',
              borderRadius: '12px',
              border: 'none',
              background: currentTab === tab.id ? 'var(--accent)' : 'transparent',
              color: currentTab === tab.id ? 'white' : 'var(--text-600)',
              fontWeight: 700,
              fontSize: '14px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.2s ease'
            }}
          >
            <span>{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      <div className="lsrw-content-area" style={{ minHeight: '60vh' }}>
        {mainContent}
      </div>
    </div>
  );
};

const LSRWModule = () => {
  const { state } = useLSRW();
  const [hasEntered, setHasEntered] = React.useState(true);

  return (
    <PracticeProvider>
       {!hasEntered ? (
          <Landing onEnter={() => setHasEntered(true)} />
        ) : (
          <AssessmentContent />
        )}
    </PracticeProvider>
  );
};

export default function LSRWModuleWrapper() {
    return (
        <LSRWProvider>
            <LSRWModule />
        </LSRWProvider>
    )
}
