import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { 
  Clock, 
  Send, 
  Search, 
  RotateCw, 
  Paperclip, 
  ArrowLeft, 
  Upload, 
  Calendar, 
  Star,
  LogOut,
  ChevronDown,
  Trash2
} from 'lucide-react';
import Papa from 'papaparse';

interface EmailJob {
  id: string;
  toEmail: string;
  subject: string;
  body: string;
  status: 'SCHEDULED' | 'SENT' | 'FAILED';
  scheduledFor: string;
  sentAt?: string | null;
}

interface Campaign {
  id: string;
  subject: string;
  body: string;
  createdAt: string;
  emails: EmailJob[];
}

export default function Dashboard() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // User state
  const [user, setUser] = useState<{ id: string; name: string; email: string; avatar?: string } | null>(null);

  // Navigation & View state
  const [activeTab, setActiveTab] = useState<'SCHEDULED' | 'SENT'>('SCHEDULED');
  const [viewMode, setViewMode] = useState<'LIST' | 'COMPOSE' | 'DETAIL'>('LIST');
  const [selectedEmail, setSelectedEmail] = useState<EmailJob | null>(null);

  // Data state
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  // Compose form state
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [parsedEmails, setParsedEmails] = useState<string[]>([]);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [delaySeconds, setDelaySeconds] = useState('2');
  const [hourlyLimit, setHourlyLimit] = useState('20');
  const [scheduledDateTime, setScheduledDateTime] = useState(
    new Date(Date.now() + 60000).toISOString().slice(0, 16)
  );
  const [showSchedulePopup, setShowSchedulePopup] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // 1. Check Authentication on Mount
  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (!savedUser) {
      navigate('/login');
      return;
    }
    const parsed = JSON.parse(savedUser);
    setUser(parsed);
    fetchEmails(parsed.id);
  }, [navigate]);

  // 2. Fetch Emails from Backend
  const fetchEmails = async (userId: string) => {
    setLoading(true);
    try {
   const res = await axios.get(`https://outbox-backend-0tgm.onrender.com/api/emails/${userId}`);
      setCampaigns(res.data);
    } catch (err) {
      console.error('Error fetching emails:', err);
    } finally {
      setLoading(false);
    }
  };

  // 3. Handle CSV File Upload & Parsing
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFile(file);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const detected: string[] = [];
        results.data.forEach((row: any) => {
          const email = row.email || row.Email || row['E-mail'] || Object.values(row)[0];
          if (email && typeof email === 'string' && email.includes('@')) {
            detected.push(email.trim());
          }
        });
        setParsedEmails(detected);
      },
    });
  };

  // 4. Submit Scheduled Batch
  const handleScheduleSubmit = async () => {
    if (!csvFile) {
      alert('Please upload a CSV file containing recipient emails.');
      return;
    }
    if (!subject.trim()) {
      alert('Please enter an email subject.');
      return;
    }
    if (!user) return;

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('csv', csvFile);
      formData.append('userId', user.id);
      formData.append('subject', subject);
      formData.append('body', body);
      formData.append('startTime', new Date(scheduledDateTime).toISOString());
      formData.append('delaySeconds', delaySeconds || '2');
      formData.append('hourlyLimit', hourlyLimit || '20');

      
        await axios.post(`https://outbox-backend-0tgm.onrender.com/api/schedule`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      alert('Emails successfully scheduled!');
      // Reset form
      setCsvFile(null);
      setParsedEmails([]);
      setSubject('');
      setBody('');
      setShowSchedulePopup(false);
      setViewMode('LIST');
      fetchEmails(user.id);
    } catch (error) {
      console.error(error);
      alert('Failed to schedule emails. Please check your backend connection.');
    } finally {
      setSubmitting(false);
    }
  };

  // Flatten all email jobs across campaigns
  const allEmails = campaigns.flatMap((c) => c.emails);
  const scheduledCount = allEmails.filter((e) => e.status === 'SCHEDULED').length;
  const sentCount = allEmails.filter((e) => e.status === 'SENT').length;

  const displayedEmails = allEmails.filter((e) => {
    const matchesTab = e.status === activeTab;
    const matchesSearch =
      e.toEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.subject.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  const formatTimestamp = (dateStr?: string | null) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hour12: true,
    });
  };

  return (
    <div className="flex h-screen bg-[#FDFDFD] font-sans antialiased text-gray-800">
      {/* ----------------- LEFT SIDEBAR ----------------- */}
      <aside className="w-64 border-r border-gray-100 flex flex-col justify-between p-4 bg-white select-none">
        <div>
          {/* Logo */}
          <div className="px-3 py-2 mb-4">
            <span className="text-2xl font-black tracking-tighter text-black">ONB</span>
          </div>

          {/* User Profile Pill */}
          {user && (
            <div className="flex items-center gap-3 p-2 bg-gray-50 rounded-xl mb-6 border border-gray-100">
              <img
                src={user.avatar || 'https://via.placeholder.com/40'}
                alt={user.name}
                className="w-9 h-9 rounded-full object-cover border border-gray-200"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-gray-900 truncate">{user.name}</p>
                <p className="text-[11px] text-gray-400 truncate">{user.email}</p>
              </div>
              <ChevronDown className="w-4 h-4 text-gray-400" />
            </div>
          )}

          {/* Compose Button */}
          <button
            onClick={() => setViewMode('COMPOSE')}
            className="w-full py-2.5 px-4 mb-6 rounded-full border border-[#00A859] text-[#00A859] font-medium text-sm hover:bg-[#E8F5E9] transition-colors flex items-center justify-center gap-2"
          >
            Compose
          </button>

          {/* Core Navigation Tabs */}
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-gray-400 px-3 uppercase tracking-wider mb-2">Core</p>
            <button
              onClick={() => {
                setActiveTab('SCHEDULED');
                setViewMode('LIST');
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                activeTab === 'SCHEDULED' && viewMode === 'LIST'
                  ? 'bg-[#E8F5E9] text-[#00A859]'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4" />
                <span>Scheduled</span>
              </div>
              <span className="text-xs font-semibold text-gray-500">{scheduledCount}</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('SENT');
                setViewMode('LIST');
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                activeTab === 'SENT' && viewMode === 'LIST'
                  ? 'bg-[#E8F5E9] text-[#00A859]'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Send className="w-4 h-4" />
                <span>Sent</span>
              </div>
              <span className="text-xs font-semibold text-gray-500">{sentCount}</span>
            </button>
          </div>
        </div>

        {/* Logout */}
        <button
          onClick={() => {
            localStorage.removeItem('user');
            navigate('/login');
          }}
          className="flex items-center gap-2 px-3 py-2 text-xs text-red-500 hover:bg-red-50 rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Log out</span>
        </button>
      </aside>

      {/* ----------------- MAIN CONTENT AREA ----------------- */}
      <main className="flex-1 flex flex-col overflow-hidden bg-white">
        {/* VIEW 1: EMAIL LIST VIEW */}
        {viewMode === 'LIST' && (
          <div className="flex-1 flex flex-col">
            {/* Top Bar */}
            <div className="h-14 border-b border-gray-100 flex items-center justify-between px-6">
              <div className="relative w-96">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[#F8F9FA] rounded-full pl-9 pr-4 py-1.5 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-[#00A859]"
                />
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => user && fetchEmails(user.id)}
                  title="Refresh emails"
                  className="p-1.5 text-gray-400 hover:text-gray-600 rounded-md hover:bg-gray-50"
                >
                  <RotateCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#00A859]' : ''}`} />
                </button>
              </div>
            </div>

            {/* Email Rows */}
            <div className="flex-1 overflow-y-auto divide-y divide-gray-50">
              {displayedEmails.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-gray-400 text-xs">
                  <Clock className="w-8 h-8 mb-2 stroke-1 text-gray-300" />
                  <p>No {activeTab.toLowerCase()} emails found.</p>
                </div>
              ) : (
                displayedEmails.map((email) => (
                  <div
                    key={email.id}
                    onClick={() => {
                      setSelectedEmail(email);
                      setViewMode('DETAIL');
                    }}
                    className="flex items-center justify-between px-6 py-3.5 hover:bg-gray-50/75 cursor-pointer text-xs transition-colors"
                  >
                    <div className="flex items-center gap-4 flex-1 min-w-0 pr-4">
                      <span className="font-semibold text-gray-900 w-36 truncate">To: {email.toEmail}</span>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#FFF3E0] text-[#E65100]">
                        <Clock className="w-3 h-3" />
                        {formatTimestamp(email.status === 'SENT' ? email.sentAt : email.scheduledFor)}
                      </span>
                      <p className="text-gray-700 truncate font-medium">{email.subject}</p>
                      <span className="text-gray-400 truncate">- {email.body}</span>
                    </div>
                    <Star className="w-4 h-4 text-gray-300 hover:text-yellow-400 shrink-0" />
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* VIEW 2: COMPOSE NEW EMAIL VIEW */}
        {viewMode === 'COMPOSE' && (
          <div className="flex-1 flex flex-col relative overflow-y-auto">
            {/* Compose Top Bar */}
            <div className="h-14 border-b border-gray-100 flex items-center justify-between px-6">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setViewMode('LIST')}
                  className="p-1 text-gray-500 hover:text-gray-800 rounded-md hover:bg-gray-50"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <h2 className="text-sm font-semibold text-gray-900">Compose New Email</h2>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload CSV"
                  className="p-1.5 text-gray-400 hover:text-gray-600 rounded-md hover:bg-gray-50"
                >
                  <Paperclip className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setShowSchedulePopup(!showSchedulePopup)}
                  className="px-4 py-1.5 rounded-full border border-[#00A859] text-[#00A859] text-xs font-semibold hover:bg-[#E8F5E9] transition-colors"
                >
                  Send Later
                </button>
              </div>
            </div>

            {/* Compose Form Fields */}
            <div className="p-6 max-w-4xl space-y-4 text-xs">
              {/* From */}
              <div className="flex items-center border-b border-gray-100 pb-3">
                <span className="w-20 text-gray-400 font-medium">From</span>
                <span className="px-3 py-1 bg-gray-50 border border-gray-100 rounded-md text-gray-700 font-medium">
                  {user?.email || 'oliver.brown@domain.io'}
                </span>
              </div>

              {/* To (Recipients & CSV upload) */}
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <div className="flex items-center gap-2 flex-1">
                  <span className="w-20 text-gray-400 font-medium">To</span>
                  {parsedEmails.length === 0 ? (
                    <span className="text-gray-300">recipient@example.com (upload CSV list)</span>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {parsedEmails.slice(0, 3).map((em, i) => (
                        <span key={i} className="px-2 py-0.5 bg-[#E8F5E9] text-[#00A859] rounded-full text-[11px] font-medium">
                          {em}
                        </span>
                      ))}
                      {parsedEmails.length > 3 && (
                        <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full text-[11px] font-medium">
                          +{parsedEmails.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1.5 text-[#00A859] hover:underline font-semibold text-xs"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload List
                </button>
              </div>

              {/* Subject */}
              <div className="flex items-center border-b border-gray-100 pb-3">
                <span className="w-20 text-gray-400 font-medium">Subject</span>
                <input
                  type="text"
                  placeholder="Subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="flex-1 text-xs text-gray-800 focus:outline-none placeholder:text-gray-300"
                />
              </div>

              {/* Rate Limit & Delay Parameters */}
              <div className="flex items-center gap-8 border-b border-gray-100 pb-3">
                <div className="flex items-center gap-3">
                  <span className="text-gray-400 font-medium">Delay between 2 emails</span>
                  <input
                    type="number"
                    value={delaySeconds}
                    onChange={(e) => setDelaySeconds(e.target.value)}
                    placeholder="00"
                    className="w-16 px-2.5 py-1 bg-gray-50 border border-gray-100 rounded-md text-center text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#00A859]"
                  />
                  <span className="text-gray-400 text-[11px]">sec</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-gray-400 font-medium">Hourly Limit</span>
                  <input
                    type="number"
                    value={hourlyLimit}
                    onChange={(e) => setHourlyLimit(e.target.value)}
                    placeholder="00"
                    className="w-16 px-2.5 py-1 bg-gray-50 border border-gray-100 rounded-md text-center text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#00A859]"
                  />
                </div>
              </div>

              {/* Email Body & Rich Toolbar */}
              <div className="bg-[#F8F9FA] border border-gray-100 rounded-xl p-4 min-h-[260px] flex flex-col justify-between">
                <textarea
                  placeholder="Type Your Reply..."
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full bg-transparent flex-1 resize-none text-xs text-gray-800 focus:outline-none placeholder:text-gray-400 min-h-[180px]"
                />
                <div className="flex items-center gap-4 text-gray-400 pt-3 border-t border-gray-200/60 select-none">
                  <span className="cursor-pointer hover:text-gray-600 font-serif">TT</span>
                  <span className="cursor-pointer hover:text-gray-600 font-bold">B</span>
                  <span className="cursor-pointer hover:text-gray-600 italic">I</span>
                  <span className="cursor-pointer hover:text-gray-600 underline">U</span>
                  <span className="cursor-pointer hover:text-gray-600">≡</span>
                  <span className="cursor-pointer hover:text-gray-600 font-serif text-sm">“</span>
                </div>
              </div>
            </div>

            {/* POPUP: SEND LATER POPOVER (Matching Figma 22..jpeg) */}
            {showSchedulePopup && (
              <div className="absolute right-8 top-16 w-80 bg-white border border-gray-100 shadow-xl rounded-2xl p-5 z-50 text-xs">
                <h3 className="font-bold text-gray-900 mb-3">Send Later</h3>
                <div className="mb-4">
                  <label className="block text-gray-400 text-[11px] mb-1">Pick date & time</label>
                  <div className="relative">
                    <input
                      type="datetime-local"
                      value={scheduledDateTime}
                      onChange={(e) => setScheduledDateTime(e.target.value)}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-[#00A859]"
                    />
                    <Calendar className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div className="space-y-2 mb-6 text-gray-600">
                  <p
                    onClick={() => {
                      const t = new Date();
                      t.setDate(t.getDate() + 1);
                      t.setHours(9, 0, 0, 0);
                      setScheduledDateTime(t.toISOString().slice(0, 16));
                    }}
                    className="p-1.5 hover:bg-gray-50 rounded cursor-pointer transition-colors"
                  >
                    Tomorrow
                  </p>
                  <p
                    onClick={() => {
                      const t = new Date();
                      t.setDate(t.getDate() + 1);
                      t.setHours(10, 0, 0, 0);
                      setScheduledDateTime(t.toISOString().slice(0, 16));
                    }}
                    className="p-1.5 hover:bg-gray-50 rounded cursor-pointer transition-colors"
                  >
                    Tomorrow, 10:00 AM
                  </p>
                  <p
                    onClick={() => {
                      const t = new Date();
                      t.setDate(t.getDate() + 1);
                      t.setHours(11, 0, 0, 0);
                      setScheduledDateTime(t.toISOString().slice(0, 16));
                    }}
                    className="p-1.5 hover:bg-gray-50 rounded cursor-pointer transition-colors"
                  >
                    Tomorrow, 11:00 AM
                  </p>
                  <p
                    onClick={() => {
                      const t = new Date();
                      t.setDate(t.getDate() + 1);
                      t.setHours(15, 0, 0, 0);
                      setScheduledDateTime(t.toISOString().slice(0, 16));
                    }}
                    className="p-1.5 hover:bg-gray-50 rounded cursor-pointer transition-colors"
                  >
                    Tomorrow, 3:00 PM
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                  <button
                    onClick={() => setShowSchedulePopup(false)}
                    className="px-3 py-1.5 text-gray-500 hover:text-gray-800 text-xs font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    disabled={submitting}
                    onClick={handleScheduleSubmit}
                    className="px-4 py-1.5 bg-[#00A859] text-white rounded-full text-xs font-semibold hover:bg-green-700 transition-colors disabled:opacity-50"
                  >
                    {submitting ? 'Scheduling...' : 'Done'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VIEW 3: DETAIL VIEW */}
        {viewMode === 'DETAIL' && selectedEmail && (
          <div className="flex-1 flex flex-col p-6 overflow-y-auto text-xs">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-6">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setViewMode('LIST')}
                  className="p-1 text-gray-500 hover:text-gray-800 rounded-md hover:bg-gray-50"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <h2 className="text-sm font-bold text-gray-900">{selectedEmail.subject}</h2>
              </div>
              <div className="flex items-center gap-3">
                <Star className="w-4 h-4 text-gray-300 hover:text-yellow-400 cursor-pointer" />
                <Trash2 className="w-4 h-4 text-gray-300 hover:text-red-500 cursor-pointer" />
              </div>
            </div>

            <div className="flex items-start gap-4 mb-6">
              <div className="w-10 h-10 rounded-full bg-[#00A859] text-white flex items-center justify-center font-bold text-sm">
                {selectedEmail.toEmail.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-gray-900">
                    Recipient: <span className="font-normal text-gray-600">{selectedEmail.toEmail}</span>
                  </p>
                  <span className="text-gray-400 text-[11px]">
                    {formatTimestamp(selectedEmail.sentAt || selectedEmail.scheduledFor)}
                  </span>
                </div>
                <p className="text-gray-400 text-[11px]">Status: {selectedEmail.status}</p>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-6 border border-gray-100 whitespace-pre-wrap text-gray-800 font-sans leading-relaxed">
              {selectedEmail.body}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}