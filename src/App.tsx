/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, 
  Upload, 
  Sparkles, 
  MessageSquare, 
  X, 
  Send, 
  Menu, 
  Search,
  BookOpen,
  History,
  LayoutDashboard,
  BrainCircuit,
  Bot
} from 'lucide-react';
import { PDFViewer } from './components/PDFViewer';
import { analyzePdf, summarizePdf, type ChatMessage } from './services/aiService';
import { cn } from './lib/utils';

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [pdfText, setPdfText] = useState("");
  const [isAiPanelOpen, setIsAiPanelOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [summary, setSummary] = useState("");
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (uploadedFile && uploadedFile.type === "application/pdf") {
      setFile(uploadedFile);
      setMessages([]);
      setSummary("");
      setIsAiPanelOpen(false);
    }
  };

  const handleTextExtracted = (text: string) => {
    setPdfText(text);
  };

  const handleSendMessage = async () => {
    if (!input.trim() || !pdfText) return;

    const userMsg: ChatMessage = { role: "user", content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);
    setIsAiPanelOpen(true);

    const botResponse = await analyzePdf(pdfText, input, messages);
    const botMsg: ChatMessage = { role: "model", content: botResponse };
    setMessages(prev => [...prev, botMsg]);
    setIsTyping(false);
  };

  const startSummary = async () => {
    if (!pdfText) return;
    setIsSummarizing(true);
    setIsAiPanelOpen(true);
    const result = await summarizePdf(pdfText);
    setSummary(result);
    setMessages(prev => [...prev, { 
      role: "model", 
      content: `### 文档摘要\n\n${result}` 
    }]);
    setIsSummarizing(false);
  };

  return (
    <div className="flex h-screen w-full bg-slate-950 font-sans text-slate-100 overflow-hidden">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex w-72 flex-col glass-dark border-r border-white/5 p-6 gap-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Bot className="text-white" size={24} />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight">NovaPDF <span className="text-blue-400">AI</span></h1>
            <p className="text-[10px] text-white/40 uppercase tracking-widest font-semibold font-mono">Precision Reading</p>
          </div>
        </div>

        <nav className="flex flex-col gap-2">
          <NavItem icon={<LayoutDashboard size={20} />} label="仪表板" active />
          <NavItem icon={<BookOpen size={20} />} label="最近阅读" />
          <NavItem icon={<History size={20} />} label="AI 历史" />
          <NavItem icon={<BrainCircuit size={20} />} label="知识库" />
        </nav>

        <div className="mt-auto">
          <div className="glass p-4 rounded-2xl border border-white/10">
            <h3 className="text-xs font-semibold text-white/50 mb-2 font-mono">USAGE</h3>
            <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden mb-2">
              <div className="h-full w-2/3 bg-blue-500 rounded-full" />
            </div>
            <p className="text-[10px] text-white/40">AI Credits: 640 / 1000</p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* Header */}
        <header className="h-16 flex items-center justify-between px-6 glass-dark border-b border-white/5 z-20">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden p-2 hover:bg-white/5 rounded-lg"
            >
              <Menu size={24} />
            </button>
            <div className="hidden md:flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-full border border-white/5">
              <Search size={14} className="text-white/40" />
              <input 
                type="text" 
                placeholder="搜索文档内容..." 
                className="bg-transparent border-none text-xs focus:ring-0 w-48 placeholder:text-white/30"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-500 transition-all cursor-pointer shadow-lg shadow-blue-500/20 text-xs font-medium">
              <Upload size={14} />
              <span>上传 PDF</span>
              <input type="file" accept=".pdf" className="hidden" onChange={handleFileUpload} />
            </label>
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 border border-white/20" />
          </div>
        </header>

        {/* Viewport content */}
        <div className="flex-1 flex flex-col lg:flex-row p-4 gap-4 overflow-hidden">
          {/* PDF Viewer */}
          <div className="flex-1 min-w-0">
            <PDFViewer 
              file={file} 
              onTextExtracted={handleTextExtracted} 
            />
          </div>

          {/* AI Helper Bar - Collapsed State or Side Panel */}
          <div className={cn(
            "fixed inset-y-0 right-0 w-full md:w-[400px] lg:static lg:w-[350px] z-30 transition-all duration-300 transform",
            isAiPanelOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"
          )}>
            <div className="glass-dark h-full flex flex-col rounded-3xl border border-white/10 shadow-2xl overflow-hidden">
              <div className="p-4 flex items-center justify-between border-b border-white/5">
                <div className="flex items-center gap-2">
                  <Sparkles size={18} className="text-blue-400" />
                  <span className="font-semibold text-sm">Nova AI 助手</span>
                </div>
                <button 
                  onClick={() => setIsAiPanelOpen(false)}
                  className="lg:hidden p-1.5 hover:bg-white/10 rounded-lg"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Chat Content */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
                {messages.length === 0 && !isTyping && (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
                    <div className="w-16 h-16 rounded-full bg-blue-500/10 flex items-center justify-center">
                      <MessageSquare className="text-blue-400" size={32} />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold mb-1">开始智能对话</h4>
                      <p className="text-xs text-white/40">上传文档后，我可以为您总结要点、回答问题或进行深入分析。</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 w-full">
                      <button 
                        onClick={startSummary}
                        disabled={!pdfText || isSummarizing}
                        className="p-3 glass rounded-xl text-[10px] font-medium hover:bg-white/10 transition-all disabled:opacity-30"
                      >
                        一键总结
                      </button>
                      <button className="p-3 glass rounded-xl text-[10px] font-medium hover:bg-white/10 transition-all">
                        提取术语
                      </button>
                    </div>
                  </div>
                )}

                <AnimatePresence>
                  {messages.map((msg, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={cn(
                        "flex",
                        msg.role === 'user' ? "justify-end" : "justify-start"
                      )}
                    >
                      <div className={cn(
                        "max-w-[85%] p-3 rounded-2xl text-sm leading-relaxed",
                        msg.role === 'user' 
                          ? "bg-blue-600 text-white rounded-tr-none" 
                          : "glass-dark border border-white/5 rounded-tl-none prose prose-invert prose-sm"
                      )}>
                        {msg.content.split('\n').map((line, idx) => (
                          <p key={idx} className={idx > 0 ? "mt-2" : ""}>{line}</p>
                        ))}
                      </div>
                    </motion.div>
                  ))}
                  {isTyping && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex justify-start"
                    >
                      <div className="glass-dark p-3 rounded-2xl rounded-tl-none">
                        <div className="flex gap-1">
                          <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" />
                          <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                          <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:0.4s]" />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                <div ref={chatEndRef} />
              </div>

              {/* Chat Input */}
              <div className="p-4 bg-white/5 border-t border-white/5">
                <div className="flex items-center gap-2 glass px-3 py-1.5 rounded-2xl border border-white/10 focus-within:border-blue-500/50 transition-all">
                  <input
                    type="text"
                    placeholder={pdfText ? "向 AI 提问..." : "请先加载文档..."}
                    className="flex-1 bg-transparent border-none text-xs focus:ring-0 placeholder:text-white/30"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    disabled={!pdfText || isTyping}
                  />
                  <button 
                    onClick={handleSendMessage}
                    disabled={!pdfText || !input.trim() || isTyping}
                    className="p-1.5 bg-blue-600 hover:bg-blue-500 transition-all rounded-lg disabled:opacity-30"
                  >
                    <Send size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile AI Trigger */}
        {!isAiPanelOpen && (
          <button 
            onClick={() => setIsAiPanelOpen(true)}
            className="lg:hidden fixed bottom-6 right-6 w-14 h-14 bg-blue-600 rounded-full flex items-center justify-center shadow-xl shadow-blue-600/40 z-30 animate-pulse"
          >
            <Sparkles size={24} />
          </button>
        )}
      </main>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, x: -300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -300 }}
            className="fixed inset-0 z-50 lg:hidden"
          >
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)} />
            <aside className="relative w-72 h-full glass-dark border-r border-white/10 p-6 flex flex-col gap-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Bot className="text-blue-400" size={28} />
                  <span className="font-bold text-lg">NovaPDF</span>
                </div>
                <button onClick={() => setIsMobileMenuOpen(false)} className="p-2 hover:bg-white/10 rounded-lg">
                  <X size={20} />
                </button>
              </div>
              <nav className="flex flex-col gap-2">
                <NavItem icon={<LayoutDashboard size={20} />} label="仪表板" active />
                <NavItem icon={<BookOpen size={20} />} label="最近阅读" />
                <NavItem icon={<History size={20} />} label="AI 历史" />
                <NavItem icon={<BrainCircuit size={20} />} label="知识库" />
              </nav>
            </aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NavItem({ icon, label, active = false }: { icon: React.ReactNode, label: string, active?: boolean }) {
  return (
    <button className={cn(
      "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium",
      active 
        ? "bg-blue-600/20 text-blue-400 border border-blue-500/20 shadow-[0_0_20px_rgba(37,99,235,0.1)]" 
        : "text-white/60 hover:text-white hover:bg-white/5"
    )}>
      {icon}
      <span>{label}</span>
    </button>
  );
}
