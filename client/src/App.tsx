import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AnalysisResult, PaperCandidate, TopicView as TopicViewType, ChapterInfo } from './types/api';
import Upload from './components/Upload';
import CandidatePicker from './components/CandidatePicker';
import ChapterPicker from './components/ChapterPicker';
import Results from './components/Results';
import StudyManager from './components/StudyManager';
import ThemeToggle from './components/ThemeToggle';
import AccountMenu from './components/AccountMenu';
import ApiKeySettings from './components/ApiKeySettings';
import { apiFetch } from './lib/api';
import { onAuthChange } from './lib/auth';
import { loadLibrary, onStudiesChange } from './lib/studies';
import TopicView from './components/TopicView';

function App() {
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [candidates, setCandidates] = useState<PaperCandidate[] | null>(null);
  const [topicView, setTopicView] = useState<TopicViewType | null>(null);
  const [chapterInfo, setChapterInfo] = useState<{ file: File; chapters: ChapterInfo[]; totalPages: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showStudies, setShowStudies] = useState(false);
  const [studyCount, setStudyCount] = useState<number | null>(null);

  // Kept fresh from anywhere (Results, StudyManager, sign-in import) via onStudiesChange,
  // so the tooltip is right even though the button that shows it never mounts that state.
  useEffect(() => {
    let cancelled = false;
    const refreshCount = () => {
      loadLibrary()
        .then((library) => {
          if (!cancelled) setStudyCount(library.studies.length);
        })
        .catch(() => {
          if (!cancelled) setStudyCount(null);
        });
    };
    refreshCount();
    const offAuth = onAuthChange(refreshCount);
    const offStudies = onStudiesChange(refreshCount);
    return () => {
      cancelled = true;
      offAuth();
      offStudies();
    };
  }, []);

  const runAnalyze = async (file: File, startPage?: number, endPage?: number) => {
    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);
    if (startPage !== undefined) formData.append('start_page', String(startPage));
    if (endPage !== undefined) formData.append('end_page', String(endPage));

    try {
      const response = await apiFetch('/api/analyze', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Analysis failed');
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = async (file: File) => {
    setError(null);
    setCandidates(null);
    setChapterInfo(null);

    if (file.name.toLowerCase().endsWith('.pdf')) {
      setLoading(true);
      try {
        const formData = new FormData();
        formData.append('file', file);
        const response = await apiFetch('/api/detect-chapters', {
          method: 'POST',
          body: formData,
        });
        const data = await response.json();
        if (response.ok && data.show_picker) {
          setChapterInfo({ file, chapters: data.chapters, totalPages: data.total_pages });
          setLoading(false);
          return;
        }
      } catch {
        // detection is best-effort — fall through to a direct analysis either way
      }
    }

    await runAnalyze(file);
  };

  const handleSelectChapter = async (range: { start_page: number; end_page: number } | null) => {
    if (!chapterInfo) return;
    const file = chapterInfo.file;
    setChapterInfo(null);
    await runAnalyze(file, range?.start_page, range?.end_page);
  };

  const handleIdentifyPaper = async (description: string) => {
    setLoading(true);
    setError(null);
    setCandidates(null);

    try {
      const response = await apiFetch('/api/identify-paper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to identify paper');
      
      const foundCandidates = data.candidates || [];
      if (foundCandidates.length === 0) {
        throw new Error("We couldn't find any matching readings or papers for your description.");
      }
      setCandidates(foundCandidates);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeCandidate = async (candidate: PaperCandidate) => {
    setLoading(true);
    setError(null);

    try {
      const response = await apiFetch('/api/analyze-identified', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: candidate.author,
          work: candidate.work,
          period: candidate.period,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Analysis failed');
      setResult(data);
      setCandidates(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const handleTopicView = async (philosopher: string, topic: string) => {
    setLoading(true);
    setError(null);
    setCandidates(null);

    try {
      const response = await apiFetch('/api/topic-view', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ philosopher, topic }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to generate topic view');
      if (data.error) throw new Error(data.error);
      setTopicView(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const handleNewAnalysis = () => {
    setResult(null);
    setCandidates(null);
    setTopicView(null);
    setChapterInfo(null);
    setError(null);
    setShowStudies(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-maroon-900">
      <div className="fixed top-4 right-4 z-50 flex items-center gap-2">
        <AccountMenu />
        <ApiKeySettings />
        <ThemeToggle />
      </div>
      {!showStudies && (
        <button
          onClick={() => setShowStudies(true)}
          className="group fixed top-4 left-4 z-50 grid place-items-center rounded bg-maroon-700 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-maroon-800 dark:bg-gold-500 dark:text-maroon-900 dark:hover:bg-gold-700"
        >
          <span
            className={`col-start-1 row-start-1 transition-opacity duration-200 ${studyCount ? 'group-hover:opacity-0' : ''}`}
          >
            My Studies
          </span>
          {!!studyCount && (
            <span className="col-start-1 row-start-1 whitespace-nowrap opacity-0 transition-opacity duration-200 group-hover:opacity-100">
              {studyCount} {studyCount === 1 ? 'study' : 'studies'}
            </span>
          )}
        </button>
      )}
      <AnimatePresence mode="wait">
        {showStudies ? (
          <motion.div key="studies" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3 }}>
            <StudyManager onBack={() => setShowStudies(false)} />
          </motion.div>
        ) : result ? (
          <motion.div key="results" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3 }}>
            <Results result={result} onNew={handleNewAnalysis} />
          </motion.div>
        ) : topicView ? (
          <motion.div key="topic-view" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3 }}>
            <TopicView view={topicView} onNew={handleNewAnalysis} />
          </motion.div>
        ) : candidates ? (
          <motion.div key="candidates" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3 }}>
            <CandidatePicker candidates={candidates} onSelect={handleAnalyzeCandidate} onBack={() => setCandidates(null)} loading={loading} />
          </motion.div>
        ) : chapterInfo ? (
          <motion.div key="chapters" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3 }}>
            <ChapterPicker chapters={chapterInfo.chapters} totalPages={chapterInfo.totalPages} onSelect={handleSelectChapter} onBack={() => setChapterInfo(null)} loading={loading} />
          </motion.div>
        ) : (
          <motion.div key="upload" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3 }}>
            <Upload onAnalyze={handleAnalyze} onIdentifyPaper={handleIdentifyPaper} onTopicView={handleTopicView} loading={loading} error={error} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
