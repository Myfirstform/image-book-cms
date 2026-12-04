import { useEffect, useState, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { FaSearchPlus, FaSearchMinus, FaTimes, FaExpand, FaCompress, FaInfoCircle, FaUpload } from 'react-icons/fa';
import { useHotkeys } from 'react-hotkeys-hook';

interface Book {
  id: string;
  book_number: number | null;
  title: string;
  description: string | null;
  price: number;
  image_url: string;
  created_at: string;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;
const GRID_COLUMNS = [1, 2, 3, 4, 5]; // Columns for different zoom levels

const Publications = () => {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [gridZoom, setGridZoom] = useState(3); // Default zoom level (index in GRID_COLUMNS)
  const imageRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const gridContainerRef = useRef<HTMLDivElement>(null);

  // Calculate grid columns based on zoom level
  const gridColumns = GRID_COLUMNS[Math.min(gridZoom, GRID_COLUMNS.length - 1)];

  useEffect(() => {
    fetchBooks();
  }, []);

  const fetchBooks = async () => {
    try {
      const { data, error } = await supabase
        .from("books")
        .select("*")
        .order("book_number", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });

      if (error) throw error;
      setBooks(data || []);
    } catch (error) {
      console.error("Error fetching books:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleBuyClick = (bookTitle: string, bookPrice: number) => {
    const phoneNumber = "919746675758";
    const message = `Hi, I would like to buy "${bookTitle}" for ₹${bookPrice.toFixed(2)}`;
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, "_blank");
  };

  const openImageModal = (imageUrl: string) => {
    setSelectedImage(imageUrl);
    setScale(1);
    setPosition({ x: 0, y: 0 });
    document.body.style.overflow = 'hidden';
  };

  const closeImageModal = () => {
    setSelectedImage(null);
    document.body.style.overflow = 'auto';
    setIsFullscreen(false);
  };

  const zoomIn = useCallback(() => {
    setScale(prev => Math.min(prev + ZOOM_STEP, MAX_ZOOM));
    setGridZoom(prev => Math.max(prev - 1, 0));
  }, []);

  const zoomOut = useCallback(() => {
    setScale(prev => Math.max(prev - ZOOM_STEP, MIN_ZOOM));
    setGridZoom(prev => Math.min(prev + 1, GRID_COLUMNS.length - 1));
  }, []);

  const resetZoom = useCallback(() => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
    setGridZoom(2); // Reset to default zoom level
  }, []);

  // Keyboard shortcuts for zooming
  useHotkeys('ctrl+=, command+=', (e) => {
    e.preventDefault();
    zoomIn();
  }, [zoomIn]);

  useHotkeys('ctrl+-, command+-', (e) => {
    e.preventDefault();
    zoomOut();
  }, [zoomOut]);

  useHotkeys('0, escape', (e) => {
    if (selectedImage) {
      e.preventDefault();
      closeImageModal();
    } else {
      resetZoom();
    }
  }, [selectedImage]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().then(() => {
        setIsFullscreen(true);
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      });
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (scale <= 1) return;
    setIsDragging(true);
    setStartPos({ x: e.clientX - position.x, y: e.clientY - position.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || scale <= 1) return;
    setPosition({
      x: e.clientX - startPos.x,
      y: e.clientY - startPos.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1 && scale > 1) {
      const touch = e.touches[0];
      setIsDragging(true);
      setStartPos({ x: touch.clientX - position.x, y: touch.clientY - position.y });
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || e.touches.length !== 1 || scale <= 1) return;
    const touch = e.touches[0];
    setPosition({
      x: touch.clientX - startPos.x,
      y: touch.clientY - startPos.y
    });
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  return (
    <div 
      style={{ 
        minHeight: '100vh',
        fontFamily: "'Noto Sans Malayalam', 'Manjari', 'Gayathri', 'Noto Sans', sans-serif",
        backgroundColor: '#f8f9fa',
        padding: '1rem 0.75rem',
      }}
    >
      <style>{`
        @media (hover: hover) and (pointer: fine) {
          /* Hide scrollbar for Chrome, Safari and Opera */
          .modal-open::-webkit-scrollbar {
            display: none;
          }
          
          /* Hide scrollbar for IE, Edge and Firefox */
          .modal-open {
            -ms-overflow-style: none;  /* IE and Edge */
            scrollbar-width: none;  /* Firefox */
          }
          
          /* Smooth scrolling for grid */
          .publications-grid {
            scroll-behavior: smooth;
          }
        }
        
        /* Focus styles for better accessibility */
        button:focus-visible, [tabindex="0"]:focus-visible {
          outline: 3px solid #3b82f6;
          outline-offset: 2px;
        }
        
        /* Reduced motion */
        @media (prefers-reduced-motion: reduce) {
          * {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
            scroll-behavior: auto !important;
          }
        }
      `}</style>
      <style>{`
        .publications-grid {
          display: grid;
          grid-template-columns: repeat(${gridColumns}, minmax(180px, 1fr));
          gap: 1rem;
          max-width: 1400px;
          margin: 0 auto;
          padding: 1rem;
          transition: grid-template-columns 0.25s ease;
        }

        .publication-card {
          position: relative;
          display: flex;
          min-width: 0;
          flex-direction: column;
          overflow: hidden;
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
        }

        .publication-card:hover {
          border-color: #cbd5e1;
          box-shadow: 0 4px 12px rgba(15, 23, 42, 0.08);
        }

        .publication-image {
          width: 100%;
          aspect-ratio: 3/4;
          display: block;
          object-fit: cover;
        }

        .publication-content {
          display: flex;
          min-width: 0;
          flex: 1;
          flex-direction: column;
          padding: 0.875rem;
        }

        .publication-number {
          margin-bottom: 0.375rem;
          color: #64748b;
          font-size: 0.7rem;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .publication-title {
          margin-bottom: 0.5rem;
          overflow: hidden;
          color: #111827;
          font-size: 0.9375rem;
          font-weight: 600;
          line-height: 1.45;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .publication-description {
          display: -webkit-box;
          margin-bottom: 0.75rem;
          overflow: hidden;
          color: #6b7280;
          font-size: 0.8125rem;
          line-height: 1.55;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
        }

        .publication-price {
          margin-top: auto;
          margin-bottom: 0.75rem;
          color: #111827;
          font-size: 1rem;
          font-weight: 700;
        }

        .buy-button {
          width: 100%;
          padding: 0.5rem 0.75rem;
          border: none;
          border-radius: 6px;
          background: #111827;
          color: white;
          cursor: pointer;
          font-size: 0.8125rem;
          font-weight: 600;
          transition: background-color 0.2s ease;
        }

        .buy-button:hover {
          background: #374151;
        }

        @media (max-width: 1200px) {
          .publications-grid {
            grid-template-columns: repeat(3, 1fr);
          }
        }

        @media (max-width: 768px) {
          .publications-grid {
            grid-template-columns: repeat(2, 1fr);
            gap: 0.75rem;
            padding: 0.75rem;
          }
        }

        @media (max-width: 480px) {
          .publications-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="publications-grid" role="grid" aria-label="Publications">
        {loading ? (
          [...Array(6)].map((_, i) => (
            <div
              key={i}
              style={{
                background: 'white',
                borderRadius: '12px',
                overflow: 'hidden',
                boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
              }}
            >
              <div style={{
                width: '100%',
                aspectRatio: '3/4',
                backgroundColor: '#e0e0e0'
              }} />
              <div style={{ padding: '1.25rem' }}>
                <div style={{
                  height: '1.5rem',
                  backgroundColor: '#e0e0e0',
                  borderRadius: '4px',
                  marginBottom: '0.5rem'
                }} />
                <div style={{
                  height: '1rem',
                  backgroundColor: '#e0e0e0',
                  borderRadius: '4px',
                  width: '66%'
                }} />
              </div>
            </div>
          ))
        ) : books.length === 0 ? (
          <div style={{ 
            gridColumn: '1 / -1',
            textAlign: 'center', 
            padding: '3rem 0',
            color: '#6c757d',
            fontSize: '1.1rem'
          }}>
            No publications found.
          </div>
        ) : (
          books.map((book) => (
            <div 
              key={book.id}
              className="publication-card"
            >
              <img
                src={book.image_url}
                alt={`Cover of ${book.title}`}
                className="publication-image"
                loading="lazy"
                onClick={() => openImageModal(book.image_url)}
                style={{ cursor: 'zoom-in' }}
              />
              <div className="publication-content">
                {book.book_number && (
                  <p className="publication-number">Book No. {book.book_number}</p>
                )}
                <h3 className="publication-title">{book.title}</h3>
                {book.description && (
                  <p className="publication-description">{book.description}</p>
                )}
                <p className="publication-price">₹{book.price.toFixed(2)}</p>
                <button 
                  className="buy-button"
                  onClick={() => handleBuyClick(book.title, book.price)}
                >
                  Buy Now
                </button>
              </div>
            </div>
          ))
        )}
      </div>

    {selectedImage && (
      <div 
        ref={containerRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.9)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          cursor: isDragging ? 'grabbing' : 'grab',
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div 
          style={{
            position: 'relative',
            transform: `scale(${scale}) translate(${position.x}px, ${position.y}px)`,
            transition: isDragging ? 'none' : 'transform 0.15s ease',
            maxWidth: '90vw',
            maxHeight: '90vh',
          }}
        >
          <img
            ref={imageRef}
            src={selectedImage}
            alt="Enlarged view"
            style={{
              maxWidth: '100%',
              maxHeight: '90vh',
              display: 'block',
              userSelect: 'none',
            }}
          />
        </div>
        
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          display: 'flex',
          gap: '10px',
          zIndex: 1001,
        }}>
          <button 
            onClick={zoomIn}
            style={buttonStyle}
            title="Zoom In (Ctrl + Scroll Up)"
          >
            <FaSearchPlus />
          </button>
          <button 
            onClick={zoomOut}
            style={buttonStyle}
            title="Zoom Out (Ctrl + Scroll Down)"
          >
            <FaSearchMinus />
          </button>
          <button 
            onClick={resetZoom}
            style={buttonStyle}
            title="Reset Zoom"
          >
            100%
          </button>
          <button 
            onClick={toggleFullscreen}
            style={buttonStyle}
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          >
            {isFullscreen ? <FaCompress /> : <FaExpand />}
          </button>
          <button 
            onClick={closeImageModal}
            style={buttonStyle}
            title="Close (Esc)"
          >
            <FaTimes />
          </button>
        </div>
      </div>
    )}
    </div>
  );
};

const buttonStyle = {
  background: 'rgba(0, 0, 0, 0.6)',
  border: 'none',
  color: 'white',
  borderRadius: '50%',
  width: '40px',
  height: '40px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  transition: 'background 0.2s',
};

export default Publications;
