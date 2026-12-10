import { createContext, useContext, useState } from 'react';
import {
  INITIAL_HELPDESK_REQUESTS,
  INITIAL_VERIFIED_INFO,
} from '../data/demoData';

const DemoStateContext = createContext(null);

export function DemoStateProvider({ children }) {
  const [requests, setRequests] = useState(INITIAL_HELPDESK_REQUESTS);
  const [verifiedInfo, setVerifiedInfo] = useState(INITIAL_VERIFIED_INFO);

  const addHelpdeskRequest = ({ pilgrimName, question, category = 'General Inquiry', language = 'English', channel = 'Website' }) => {
    const newId = `PM-${1043 + requests.length}`;
    const newReq = {
      id: newId,
      pilgrimName: pilgrimName?.trim() || 'Anonymous Pilgrim',
      question: question.trim(),
      category,
      language,
      channel,
      status: 'Unanswered',
      timestamp: 'Just now',
      response: '',
      needsHuman: true,
    };
    setRequests((prev) => [newReq, ...prev]);
    return newReq;
  };

  const updateHelpdeskRequest = (id, updates) => {
    setRequests((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextStatus = updates.status ?? item.status;
        return {
          ...item,
          ...updates,
          needsHuman: nextStatus !== 'Resolved',
        };
      })
    );
  };

  const addVerifiedInfo = (entry) => {
    const item = {
      id: `info-${Date.now()}`,
      title: entry.title.trim(),
      category: entry.category,
      language: entry.language || 'English / తెలుగు / हिन्दी',
      content: entry.content.trim(),
      status: 'Demo Entry (Volunteer Updated)',
    };
    setVerifiedInfo((prev) => [item, ...prev]);
    return item;
  };

  return (
    <DemoStateContext.Provider
      value={{
        requests,
        verifiedInfo,
        addHelpdeskRequest,
        updateHelpdeskRequest,
        addVerifiedInfo,
      }}
    >
      {children}
    </DemoStateContext.Provider>
  );
}

export function useDemoState() {
  const ctx = useContext(DemoStateContext);
  if (!ctx) {
    throw new Error('useDemoState must be used within DemoStateProvider');
  }
  return ctx;
}
