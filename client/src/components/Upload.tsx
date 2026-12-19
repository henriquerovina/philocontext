import { ChangeEvent, FormEvent, useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface UploadProps {
  onAnalyze: (file: File) => void;
  onIdentifyPaper: (description: string) => void;
  onTopicView: (philosopher: string, topic: string) => void;
  loading: boolean;
  error: string | null;
}

type UploadMode = 'upload' | 'describe' | 'topic';

const MAX_UPLOAD_MB = 10;

export default function Upload({ onAnalyze, onIdentifyPaper, onTopicView, loading, error }: UploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [mode, setMode] = useState<UploadMode>('upload');
  const [description, setDescription] = useState('');
  const [philosopher, setPhilosopher] = useState('');
  const [topic, setTopic] = useState('');

  const isImageFile = (f: File | null) => {
    if (!f) return false;
    return f.type.startsWith('image/');
  };

  useEffect(() => {
    if (file && isImageFile(file)) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setPreviewUrl(null);
    }
  }, [file]);

  // Keep in step with MAX_UPLOAD_MB on the server (server/config.py).
  const acceptFile = (candidate: File | undefined) => {
    if (!candidate) return;
    if (candidate.size > MAX_UPLOAD_MB * 1024 * 1024) {
      setFile(null);
      setFileError(`That file is ${(candidate.size / 1048576).toFixed(1)} MB. Philocontext is in beta, so uploads are limited to ${MAX_UPLOAD_MB} MB.`);
      return;
    }
    setFileError(null);
    setFile(candidate);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    acceptFile(e.dataTransfer.files[0]);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    acceptFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'describe') {
      if (description.trim()) {
        onIdentifyPaper(description.trim());
      }
    } else if (mode === 'topic') {
      if (philosopher.trim() && topic.trim()) {
        onTopicView(philosopher.trim(), topic.trim());
      }
    } else {
      if (file) onAnalyze(file);
    }
  };

  return (
    <motion.div
      className="min-h-screen flex items-center justify-center px-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      <div className="w-full max-w-md space-y-6">
        <motion.h1 initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-4xl font-bold font-serif text-maroon-700 dark:text-gray-50">
          Philocontext
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="text-lg text-gray-600 dark:text-gray-300">
          Understand philosophy papers instantly
        </motion.p>

        <motion.form onSubmit={handleSubmit} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 border border-gray-100 dark:border-maroon-700">
          {mode === 'upload' ? (
            <>
              <div
                onDrop={handleDrop}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition ${
                  isDragging ? 'border-maroon-700 dark:border-gold-500 bg-maroon-50 dark:bg-gold-500/10' : 'border-gray-300 dark:border-gray-600 hover:border-maroon-700/40 dark:hover:border-gold-500/40'
                }`}
              >
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp"
                  onChange={handleFileChange}
                  className="hidden"
                  id="file-input"
                />
                <label htmlFor="file-input" className="block cursor-pointer">
                  {previewUrl ? (
                    <div className="space-y-3">
                      <img src={previewUrl} alt="Preview" className="max-h-40 mx-auto rounded-lg object-contain" />
                      <p className="text-gray-600 dark:text-gray-300 text-sm truncate">{file?.name}</p>
                    </div>
                  ) : (
                    <p className="text-gray-600 dark:text-gray-300">
                      {file ? file.name : 'Drag PDF or image here or click to select'}
                    </p>
                  )}
                </label>
              </div>

              {(fileError || error) && <p className="text-red-500 mt-4 text-sm">{fileError ?? error}</p>}

              <motion.button
                whileTap={{ scale: 0.97 }}
                type="submit"
                disabled={!file || loading}
                className="w-full mt-6 bg-maroon-700 hover:bg-maroon-800 dark:bg-gold-500 dark:hover:bg-gold-700 dark:text-maroon-900 text-white py-2 rounded-lg font-semibold disabled:opacity-50 transition-colors"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-1.5">
                    Analyzing
                    <span className="inline-flex gap-0.5">
                      {[0, 0.2, 0.4].map((d) => (
                        <span key={d} className="w-1.5 h-1.5 bg-current rounded-full animate-pulse-dot" style={{ animationDelay: `${d}s` }} />
                      ))}
                    </span>
                  </span>
                ) : 'Analyze'}
              </motion.button>

              <div className="mt-4 text-center space-y-2">
                <button
                  type="button"
                  onClick={() => setMode('describe')}
                  className="block w-full text-sm text-maroon-700 dark:text-gold-500 hover:underline font-medium"
                >
                  Don't have the reading or paper?
                </button>
                <button
                  type="button"
                  onClick={() => setMode('topic')}
                  className="block w-full text-sm text-maroon-700 dark:text-gold-500 hover:underline font-medium"
                >
                  Just want to explore a philosopher's view on a topic?
                </button>
              </div>
            </>
          ) : mode === 'describe' ? (
            <>
              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">
                  Describe the paper or reading:
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g., Kant's Groundwork for the Metaphysics of Morals, or the paper where Descartes discusses the evil demon..."
                  rows={4}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-maroon-700 dark:focus:ring-gold-500"
                />
              </div>

              {error && <p className="text-red-500 mt-4 text-sm">{error}</p>}

              <motion.button
                whileTap={{ scale: 0.97 }}
                type="submit"
                disabled={!description.trim() || loading}
                className="w-full mt-6 bg-maroon-700 hover:bg-maroon-800 dark:bg-gold-500 dark:hover:bg-gold-700 dark:text-maroon-900 text-white py-2 rounded-lg font-semibold disabled:opacity-50 transition-colors"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-1.5">
                    Recognizing & Analyzing
                    <span className="inline-flex gap-0.5">
                      {[0, 0.2, 0.4].map((d) => (
                        <span key={d} className="w-1.5 h-1.5 bg-current rounded-full animate-pulse-dot" style={{ animationDelay: `${d}s` }} />
                      ))}
                    </span>
                  </span>
                ) : 'Find & Analyze'}
              </motion.button>

              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => setMode('upload')}
                  className="text-sm text-gray-600 dark:text-gray-400 hover:underline"
                >
                  ← Upload a file instead
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">
                  Philosopher:
                </label>
                <input
                  type="text"
                  value={philosopher}
                  onChange={(e) => setPhilosopher(e.target.value)}
                  placeholder="e.g., Immanuel Kant"
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-maroon-700 dark:focus:ring-gold-500"
                />
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">
                  Topic:
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., free will"
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-maroon-700 dark:focus:ring-gold-500"
                />
              </div>

              {error && <p className="text-red-500 mt-4 text-sm">{error}</p>}

              <motion.button
                whileTap={{ scale: 0.97 }}
                type="submit"
                disabled={!philosopher.trim() || !topic.trim() || loading}
                className="w-full mt-6 bg-maroon-700 hover:bg-maroon-800 dark:bg-gold-500 dark:hover:bg-gold-700 dark:text-maroon-900 text-white py-2 rounded-lg font-semibold disabled:opacity-50 transition-colors"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-1.5">
                    Consulting the archives
                    <span className="inline-flex gap-0.5">
                      {[0, 0.2, 0.4].map((d) => (
                        <span key={d} className="w-1.5 h-1.5 bg-current rounded-full animate-pulse-dot" style={{ animationDelay: `${d}s` }} />
                      ))}
                    </span>
                  </span>
                ) : 'Explore'}
              </motion.button>

              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => setMode('upload')}
                  className="text-sm text-gray-600 dark:text-gray-400 hover:underline"
                >
                  ← Upload a file instead
                </button>
              </div>
            </>
          )}
        </motion.form>
      </div>
    </motion.div>
  );
}
