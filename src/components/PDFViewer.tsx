import React, { useState, useEffect, useRef } from 'react';
import * as pdfjs from 'pdfjs-dist';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Loader2 } from 'lucide-react';
import { cn } from '@/src/lib/utils';

// Set worker source
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface PDFViewerProps {
  file: File | null;
  onTextExtracted: (text: string) => void;
  className?: string;
}

export const PDFViewer: React.FC<PDFViewerProps> = ({ file, onTextExtracted, className }) => {
  const [pdf, setPdf] = useState<pdfjs.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState(1.0);
  const [loading, setLoading] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!file) return;

    const loadPDF = async () => {
      setLoading(true);
      try {
        const reader = new FileReader();
        reader.onload = async (e) => {
          const contents = e.target?.result as ArrayBuffer;
          const loadingTask = pdfjs.getDocument({ data: contents });
          const loadedPdf = await loadingTask.promise;
          setPdf(loadedPdf);
          setNumPages(loadedPdf.numPages);
          setCurrentPage(1);

          // Extract text for AI
          let fullText = "";
          for (let i = 1; i <= Math.min(loadedPdf.numPages, 50); i++) { // Limit text extraction for scale
            const page = await loadedPdf.getPage(i);
            const content = await page.getTextContent();
            fullText += content.items.map((item: any) => item.str).join(" ") + "\n";
          }
          onTextExtracted(fullText);
        };
        reader.readAsArrayBuffer(file);
      } catch (err) {
        console.error("Error loading PDF:", err);
      } finally {
        setLoading(false);
      }
    };

    loadPDF();
  }, [file]);

  useEffect(() => {
    if (!pdf || !canvasRef.current || !containerRef.current) return;

    const renderPage = async () => {
      const page = await pdf.getPage(currentPage);
      
      const viewport = page.getViewport({ scale });
      const canvas = canvasRef.current!;
      const context = canvas.getContext('2d')!;

      // Handle high DPI displays
      const dpr = window.devicePixelRatio || 1;
      canvas.height = viewport.height * dpr;
      canvas.width = viewport.width * dpr;
      canvas.style.height = `${viewport.height}px`;
      canvas.style.width = `${viewport.width}px`;
      context.scale(dpr, dpr);

      const renderContext = {
        canvasContext: context,
        viewport: viewport,
      };

      await page.render(renderContext).promise;
    };

    renderPage();
  }, [pdf, currentPage, scale]);

  const changePage = (offset: number) => {
    setCurrentPage(prev => Math.min(Math.max(1, prev + offset), numPages));
  };

  if (!file) return (
    <div className={cn("flex items-center justify-center h-full border-2 border-dashed border-white/20 rounded-2xl", className)}>
      <p className="text-white/40">请上传一个PDF文件开始阅读</p>
    </div>
  );

  return (
    <div className={cn("relative flex flex-col h-full overflow-hidden glass rounded-2xl", className)}>
      {/* Controls */}
      <div className="flex items-center justify-between p-3 glass-dark border-b border-white/10">
        <div className="flex items-center gap-2">
          <button 
            onClick={() => changePage(-1)} 
            disabled={currentPage <= 1}
            className="p-2 hover:bg-white/10 rounded-lg disabled:opacity-30 transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
          <span className="text-sm font-medium w-16 text-center">
            {currentPage} / {numPages}
          </span>
          <button 
            onClick={() => changePage(1)} 
            disabled={currentPage >= numPages}
            className="p-2 hover:bg-white/10 rounded-lg disabled:opacity-30 transition-colors"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={() => setScale(s => Math.max(0.5, s - 0.1))} className="p-2 hover:bg-white/10 rounded-lg">
            <ZoomOut size={18} />
          </button>
          <span className="text-xs w-10 text-center">{Math.round(scale * 100)}%</span>
          <button onClick={() => setScale(s => Math.min(3, s + 0.1))} className="p-2 hover:bg-white/10 rounded-lg">
            <ZoomIn size={18} />
          </button>
        </div>
      </div>

      {/* Canvas Area */}
      <div 
        ref={containerRef}
        className="flex-1 overflow-auto p-4 flex justify-center bg-slate-800/20 scrollbar-hide"
      >
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-4">
            <Loader2 className="animate-spin text-blue-400" size={40} />
            <p className="text-sm text-white/60">正在加载文档...</p>
          </div>
        ) : (
          <div className="shadow-2xl shadow-black/50">
            <canvas ref={canvasRef} />
          </div>
        )}
      </div>
    </div>
  );
};
