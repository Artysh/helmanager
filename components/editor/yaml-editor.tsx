'use client';

import { useEffect, useRef, useState } from 'react';
import Editor, { OnMount } from '@monaco-editor/react';
import { useTheme } from 'next-themes';
import * as monaco from 'monaco-editor';

interface YamlEditorProps {
  value: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
  language?: string;
  height?: string;
}

export function YamlEditor({
  value,
  onChange,
  readOnly = false,
  language = 'yaml',
  height = '600px',
}: YamlEditorProps) {
  const { theme } = useTheme();
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleEditorDidMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;

    // Configure YAML language
    monaco.languages.yaml?.yamlDefaults.setDiagnosticsOptions({
      validate: true,
      schemas: [
        {
          uri: 'http://json-schema.org/draft-07/schema#',
          fileMatch: ['*.yaml', '*.yml'],
        },
      ],
    });

    // Add custom keybindings
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      // Save command - emit custom event
      const event = new CustomEvent('editor-save', { detail: editor.getValue() });
      window.dispatchEvent(event);
    });
  };

  const handleChange = (value: string | undefined) => {
    if (onChange && value !== undefined) {
      onChange(value);
    }
  };

  if (!isClient) {
    return (
      <div
        className="flex items-center justify-center border rounded"
        style={{ height }}
      >
        <p className="text-muted-foreground">Loading editor...</p>
      </div>
    );
  }

  return (
    <Editor
      height={height}
      language={language}
      value={value}
      onChange={handleChange}
      onMount={handleEditorDidMount}
      theme={theme === 'dark' ? 'vs-dark' : 'light'}
      options={{
        readOnly,
        minimap: { enabled: true },
        fontSize: 14,
        lineNumbers: 'on',
        rulers: [80, 120],
        wordWrap: 'on',
        scrollBeyondLastLine: false,
        automaticLayout: true,
        tabSize: 2,
        insertSpaces: true,
        formatOnPaste: true,
        formatOnType: true,
        bracketPairColorization: {
          enabled: true,
        },
      }}
    />
  );
}

