import Editor from '@monaco-editor/react';
import { useEffect, useRef } from 'react';

interface Props { code: string; language: string; onChange: (v: string) => void; onSnapshot: () => void }

export function CodeEditor({ code, language, onChange, onSnapshot }: Props) {
  const dirty = useRef(false);
  // Snapshot every 10s, only if the code changed since the last one.
  useEffect(() => {
    const id = setInterval(() => {
      if (dirty.current) { dirty.current = false; onSnapshot(); }
    }, 10_000);
    return () => clearInterval(id);
  }, [onSnapshot]);

  return (
    <Editor
      height="100%" language={language} value={code}
      options={{ fontFamily: 'JetBrains Mono', fontSize: 14, minimap: { enabled: false } }}
      onChange={v => { dirty.current = true; onChange(v ?? ''); }}
    />
  );
}
