import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  TextEditor,
  type AutocompleteProvider,
  type AutocompleteResult,
} from '../src/text-editor/TextEditor.js';

function ControlledTextEditor({
  initialValue,
  onRequestAutocomplete,
  autocompleteAutoOpen = true,
  onOuterKeyDown,
}: {
  initialValue: string;
  onRequestAutocomplete: AutocompleteProvider;
  autocompleteAutoOpen?: boolean;
  onOuterKeyDown?: (event: React.KeyboardEvent) => void;
}) {
  const [value, setValue] = useState(initialValue);
  return (
    <div onKeyDown={onOuterKeyDown}>
      <TextEditor
        value={value}
        onChange={setValue}
        language="coral"
        onRequestAutocomplete={onRequestAutocomplete}
        autocompleteAutoOpen={autocompleteAutoOpen}
        aria-label="Test editor"
      />
    </div>
  );
}

const sampleProvider: AutocompleteProvider = ({ value, offset, trigger }) => {
  const before = value.slice(0, offset);
  const bracket = before.match(/\[([a-z]*)$/i);
  if (bracket) {
    const prefix = bracket[1];
    const items = ['async', 'dependency', 'sync']
      .filter((label) => label.startsWith(prefix))
      .map((label) => ({ label, kind: 'relation' }));
    if (items.length === 0) return null;
    return { replaceStart: offset - prefix.length, replaceEnd: offset, items };
  }
  if (trigger === 'explicit') {
    const items: AutocompleteResult['items'] = [
      { label: 'service', kind: 'type' },
      { label: 'database', kind: 'type' },
    ];
    return { replaceStart: offset, replaceEnd: offset, items };
  }
  return null;
};

describe('TextEditor configurable hybrid autocomplete (Slice 30)', () => {
  it('opens explicitly on Ctrl+Space with item 0 active and accepts on Enter or Tab', () => {
    render(
      <ControlledTextEditor
        initialValue="a -> b ["
        onRequestAutocomplete={sampleProvider}
        autocompleteAutoOpen={false}
      />,
    );
    const textarea = screen.getByRole('textbox', { name: 'Test editor' }) as HTMLTextAreaElement;
    textarea.focus();
    textarea.setSelectionRange(8, 8);

    fireEvent.keyDown(textarea, { key: ' ', code: 'Space', ctrlKey: true });

    const listbox = screen.getByRole('listbox', { name: 'Autocomplete suggestions' });
    expect(listbox).toBeTruthy();
    expect(textarea.getAttribute('aria-expanded')).toBe('true');
    expect(textarea.getAttribute('aria-controls')).toBe(listbox.id);

    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(3);
    expect(options[0].getAttribute('aria-selected')).toBe('true');
    expect(textarea.getAttribute('aria-activedescendant')).toBe(options[0].id);

    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(textarea.value).toBe('a -> b [async');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('accepts immediately on Tab after Ctrl+Space', () => {
    render(
      <ControlledTextEditor
        initialValue="a -> b ["
        onRequestAutocomplete={sampleProvider}
        autocompleteAutoOpen={false}
      />,
    );
    const textarea = screen.getByRole('textbox', { name: 'Test editor' }) as HTMLTextAreaElement;
    textarea.focus();
    textarea.setSelectionRange(8, 8);

    fireEvent.keyDown(textarea, { key: ' ', code: 'Space', ctrlKey: true });
    fireEvent.keyDown(textarea, { key: 'Tab' });

    expect(textarea.value).toBe('a -> b [async');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('opens passively on contextual typing with activeIndex=-1 so Enter does not hijack newline', () => {
    render(
      <ControlledTextEditor
        initialValue="a -> b "
        onRequestAutocomplete={sampleProvider}
        autocompleteAutoOpen={true}
      />,
    );
    const textarea = screen.getByRole('textbox', { name: 'Test editor' }) as HTMLTextAreaElement;
    textarea.focus();

    fireEvent.change(textarea, { target: { value: 'a -> b [', selectionStart: 8, selectionEnd: 8 } });
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(textarea.getAttribute('aria-activedescendant')).toBeNull();
    for (const option of screen.getAllByRole('option')) {
      expect(option.getAttribute('aria-selected')).toBe('false');
    }

    // Enter must NOT be preventDefault'd and must dismiss the popover without inserting a completion
    const enterEvent = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    const notPrevented = fireEvent(textarea, enterEvent);
    expect(notPrevented).toBe(true);
    expect(enterEvent.defaultPrevented).toBe(false);
    expect(textarea.value).toBe('a -> b [');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('moves selection with ArrowDown/ArrowUp after passive auto-open and accepts with Enter', () => {
    render(
      <ControlledTextEditor
        initialValue="a -> b "
        onRequestAutocomplete={sampleProvider}
        autocompleteAutoOpen={true}
      />,
    );
    const textarea = screen.getByRole('textbox', { name: 'Test editor' }) as HTMLTextAreaElement;
    textarea.focus();

    fireEvent.change(textarea, { target: { value: 'a -> b [', selectionStart: 8, selectionEnd: 8 } });
    fireEvent.keyDown(textarea, { key: 'ArrowDown' });
    expect(screen.getAllByRole('option')[0].getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(textarea, { key: 'ArrowDown' });
    expect(screen.getAllByRole('option')[1].getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(textarea.value).toBe('a -> b [dependency');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('does not auto-open when autocompleteAutoOpen is false, while Ctrl+Space still works', () => {
    render(
      <ControlledTextEditor
        initialValue="a -> b "
        onRequestAutocomplete={sampleProvider}
        autocompleteAutoOpen={false}
      />,
    );
    const textarea = screen.getByRole('textbox', { name: 'Test editor' }) as HTMLTextAreaElement;
    textarea.focus();

    fireEvent.change(textarea, { target: { value: 'a -> b [', selectionStart: 8, selectionEnd: 8 } });
    expect(screen.queryByRole('listbox')).toBeNull();

    textarea.setSelectionRange(8, 8);
    fireEvent.keyDown(textarea, { key: ' ', code: 'Space', ctrlKey: true });
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('dismisses on Escape with stopPropagation and accepts on option mouseDown without blurring', () => {
    const onOuterKeyDown = vi.fn();
    render(
      <ControlledTextEditor
        initialValue="a -> b "
        onRequestAutocomplete={sampleProvider}
        autocompleteAutoOpen={true}
        onOuterKeyDown={onOuterKeyDown}
      />,
    );
    const textarea = screen.getByRole('textbox', { name: 'Test editor' }) as HTMLTextAreaElement;
    textarea.focus();

    fireEvent.change(textarea, { target: { value: 'a -> b [', selectionStart: 8, selectionEnd: 8 } });
    expect(screen.getByRole('listbox')).toBeTruthy();

    fireEvent.keyDown(textarea, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(onOuterKeyDown).not.toHaveBeenCalled();

    // Reopen and accept via mouseDown
    textarea.setSelectionRange(8, 8);
    fireEvent.keyDown(textarea, { key: ' ', code: 'Space', ctrlKey: true });
    const secondOption = screen.getAllByRole('option')[1];
    fireEvent.mouseDown(secondOption);
    expect(textarea.value).toBe('a -> b [dependency');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('closes on blur and scroll', () => {
    render(
      <ControlledTextEditor
        initialValue="a -> b "
        onRequestAutocomplete={sampleProvider}
        autocompleteAutoOpen={true}
      />,
    );
    const textarea = screen.getByRole('textbox', { name: 'Test editor' }) as HTMLTextAreaElement;
    textarea.focus();

    fireEvent.change(textarea, { target: { value: 'a -> b [', selectionStart: 8, selectionEnd: 8 } });
    expect(screen.getByRole('listbox')).toBeTruthy();
    fireEvent.scroll(textarea);
    expect(screen.queryByRole('listbox')).toBeNull();

    textarea.setSelectionRange(8, 8);
    fireEvent.keyDown(textarea, { key: ' ', code: 'Space', ctrlKey: true });
    expect(screen.getByRole('listbox')).toBeTruthy();
    fireEvent.blur(textarea);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('supports ArrowUp wrap-around, mouse hover highlight, dark theme, and caret-move dismiss', () => {
    render(
      <TextEditor
        value={'line1\n\ta -> b ['}
        onChange={vi.fn()}
        language="coral"
        editorTheme="dark"
        onRequestAutocomplete={sampleProvider}
        aria-label="Dark editor"
      />,
    );
    const textarea = screen.getByRole('textbox', { name: 'Dark editor' }) as HTMLTextAreaElement;
    Object.defineProperty(textarea, 'clientWidth', { value: 300, configurable: true });
    Object.defineProperty(textarea, 'clientHeight', { value: 120, configurable: true });
    textarea.focus();
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);

    fireEvent.keyDown(textarea, { key: ' ', code: 'Space', ctrlKey: true });
    const options = screen.getAllByRole('option');
    expect(options[0].getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(textarea, { key: 'ArrowUp' });
    expect(screen.getAllByRole('option')[2].getAttribute('aria-selected')).toBe('true');

    fireEvent.mouseEnter(screen.getAllByRole('option')[1]);
    expect(screen.getAllByRole('option')[1].getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(textarea, { key: 'ArrowLeft' });
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('closes on IME composition and falls back to indent on Tab when passive with no active item', () => {
    render(
      <ControlledTextEditor
        initialValue="a -> b "
        onRequestAutocomplete={sampleProvider}
        autocompleteAutoOpen={true}
      />,
    );
    const textarea = screen.getByRole('textbox', { name: 'Test editor' }) as HTMLTextAreaElement;
    textarea.focus();
    fireEvent.change(textarea, { target: { value: 'a -> b [', selectionStart: 8, selectionEnd: 8 } });
    expect(screen.getByRole('listbox')).toBeTruthy();

    textarea.setSelectionRange(8, 8);
    fireEvent.keyDown(textarea, { key: 'Tab' });
    expect(textarea.value).toBe('a -> b [  ');
    expect(screen.queryByRole('listbox')).toBeNull();

    // IME composition suppresses auto-open
    fireEvent.compositionStart(textarea);
    fireEvent.change(textarea, { target: { value: 'a -> b [', selectionStart: 8, selectionEnd: 8 } });
    expect(screen.queryByRole('listbox')).toBeNull();
    fireEvent.compositionEnd(textarea);
  });

  it('prevents blur on listbox scrollbar mouseDown and ignores non-primary mouse buttons on options', () => {
    render(
      <ControlledTextEditor
        initialValue="a -> b ["
        onRequestAutocomplete={sampleProvider}
        autocompleteAutoOpen={true}
      />,
    );
    const textarea = screen.getByRole('textbox', { name: 'Test editor' }) as HTMLTextAreaElement;
    textarea.focus();
    textarea.setSelectionRange(8, 8);
    fireEvent.keyDown(textarea, { key: ' ', code: 'Space', ctrlKey: true });

    const listbox = screen.getByRole('listbox');
    const listboxMouseDown = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 });
    fireEvent(listbox, listboxMouseDown);
    expect(listboxMouseDown.defaultPrevented).toBe(true);

    // Right-click (button 2) on option must NOT accept
    fireEvent.mouseDown(screen.getAllByRole('option')[0], { button: 2 });
    expect(textarea.value).toBe('a -> b [');
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('extends replaceEnd over non-collapsed selection on Ctrl+Space and bails out during IME composition', () => {
    render(
      <ControlledTextEditor
        initialValue="a -> b [oldword]"
        onRequestAutocomplete={({ offset }) => ({
          replaceStart: 8,
          replaceEnd: offset,
          items: [{ label: 'sync', kind: 'relation' }],
        })}
        autocompleteAutoOpen={false}
      />,
    );
    const textarea = screen.getByRole('textbox', { name: 'Test editor' }) as HTMLTextAreaElement;
    textarea.focus();
    textarea.setSelectionRange(8, 15); // select "oldword"

    // While composing, Ctrl+Space must be ignored
    fireEvent.compositionStart(textarea);
    fireEvent.keyDown(textarea, { key: ' ', code: 'Space', ctrlKey: true });
    expect(screen.queryByRole('listbox')).toBeNull();
    fireEvent.compositionEnd(textarea);

    // After composition ends, Ctrl+Space replaces entire selected span
    fireEvent.keyDown(textarea, { key: ' ', code: 'Space', ctrlKey: true });
    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(textarea.value).toBe('a -> b [sync]');
  });

  it('clears sticky explicit mode across whitespace/newline boundaries and multi-char paste', () => {
    const alwaysProvider: AutocompleteProvider = ({ offset }) => ({
      replaceStart: offset,
      replaceEnd: offset,
      items: [{ label: 'service', kind: 'type' }],
    });
    render(
      <ControlledTextEditor
        initialValue="ser"
        onRequestAutocomplete={alwaysProvider}
        autocompleteAutoOpen={true}
      />,
    );
    const textarea = screen.getByRole('textbox', { name: 'Test editor' }) as HTMLTextAreaElement;
    textarea.focus();
    textarea.setSelectionRange(3, 3);

    // Open explicitly -> item 0 is active
    fireEvent.keyDown(textarea, { key: ' ', code: 'Space', ctrlKey: true });
    expect(screen.getAllByRole('option')[0].getAttribute('aria-selected')).toBe('true');

    // Typing a space crosses token boundary -> drops back to passive (activeIndex = -1)
    fireEvent.change(textarea, { target: { value: 'ser ', selectionStart: 4, selectionEnd: 4 } });
    expect(screen.getAllByRole('option')[0].getAttribute('aria-selected')).toBe('false');

    // Reopen explicitly and paste multiple characters -> drops sticky explicit
    textarea.setSelectionRange(4, 4);
    fireEvent.keyDown(textarea, { key: ' ', code: 'Space', ctrlKey: true });
    expect(screen.getAllByRole('option')[0].getAttribute('aria-selected')).toBe('true');
    fireEvent.change(textarea, { target: { value: 'ser pasted', selectionStart: 10, selectionEnd: 10 } });
    expect(screen.getAllByRole('option')[0].getAttribute('aria-selected')).toBe('false');
  });

  it('clamps out-of-range replacement offsets, ignores rejected onChange selection, and clears on readOnly', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <TextEditor
        value="abc"
        onChange={onChange}
        language="coral"
        onRequestAutocomplete={() => ({
          replaceStart: -5,
          replaceEnd: 99,
          items: [{ label: 'xyz' }],
        })}
        aria-label="Clamped editor"
      />,
    );
    const textarea = screen.getByRole('textbox', { name: 'Clamped editor' }) as HTMLTextAreaElement;
    textarea.focus();
    textarea.setSelectionRange(1, 1);

    fireEvent.keyDown(textarea, { key: ' ', code: 'Space', ctrlKey: true });
    expect(screen.getByRole('listbox')).toBeTruthy();

    // Switching readOnly to true clears autocomplete state
    rerender(
      <TextEditor
        value="abc"
        onChange={onChange}
        readOnly={true}
        language="coral"
        onRequestAutocomplete={() => ({
          replaceStart: -5,
          replaceEnd: 99,
          items: [{ label: 'xyz' }],
        })}
        aria-label="Clamped editor"
      />,
    );
    expect(screen.queryByRole('listbox')).toBeNull();

    // Re-enable, accept, but parent rejects onChange (value stays "abc") -> later unrelated value must not inherit stale caret
    rerender(
      <TextEditor
        value="abc"
        onChange={onChange}
        readOnly={false}
        language="coral"
        onRequestAutocomplete={() => ({
          replaceStart: -5,
          replaceEnd: 99,
          items: [{ label: 'xyz' }],
        })}
        aria-label="Clamped editor"
      />,
    );
    textarea.setSelectionRange(1, 1);
    fireEvent.keyDown(textarea, { key: ' ', code: 'Space', ctrlKey: true });
    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('xyz');

    // Unrelated external value update while selection is at 0 should not apply stale caret=3
    textarea.setSelectionRange(0, 0);
    rerender(
      <TextEditor
        value="hello world"
        onChange={onChange}
        readOnly={false}
        language="coral"
        aria-label="Clamped editor"
      />,
    );
    expect(textarea.selectionStart).not.toBe(3);
  });
});
