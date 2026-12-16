import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { DisplayMode, boardLayout } from '../../src/frontend/components/DisplayMode.tsx';

afterEach(cleanup);

const noop = () => {};
const players = (n: number) => Array.from({ length: n }, (_, i) => ({ name: `P${i + 1}`, score: 10 - i }));

describe('boardLayout', () => {
  it('uses one column up to 6, two up to 14, then three', () => {
    expect(boardLayout(4)).toEqual({ cols: 1, perCol: 7 });
    expect(boardLayout(6)).toEqual({ cols: 1, perCol: 7 });
    expect(boardLayout(7)).toEqual({ cols: 2, perCol: 7 });
    expect(boardLayout(14)).toEqual({ cols: 2, perCol: 7 });
    expect(boardLayout(15)).toEqual({ cols: 3, perCol: 9 });
  });
});

describe('DisplayMode', () => {
  it('ranks players and shows the join code with a QR', async () => {
    render(<DisplayMode code="K7M2P" leaderboard={[{ name: 'Wei', score: 96 }, { name: 'Kyle', score: -30 }]}
      dateFilter="day" onDateFilterChange={noop} onExit={noop} />);
    const rows = document.querySelectorAll('.display-row');
    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toBe('1Wei+96');
    expect(rows[1].textContent).toBe('2Kyle-30');
    expect(rows[0]).toHaveClass('pos');
    expect(rows[1]).toHaveClass('neg');
    await waitFor(() => expect(screen.getByRole('img', { name: 'QR code to join' })).toBeInTheDocument());
    expect(screen.getByText('K7M2P')).toBeInTheDocument();
    expect(screen.getByText(location.host)).toBeInTheDocument();
  });

  it('shows only the join card before the first hand', async () => {
    render(<DisplayMode code="K7M2P" leaderboard={[]} dateFilter="day" onDateFilterChange={noop} onExit={noop} />);
    expect(document.querySelector('.display-row')).toBeNull();
    expect(screen.queryByText('Leaderboard')).toBeNull();
    expect(screen.getByText('The leaderboard appears here after the first hand')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('K7M2P')).toBeInTheDocument());
  });

  it('caps the board at what three columns hold and summarises the rest', () => {
    render(<DisplayMode code="K7M2P" leaderboard={players(30)} dateFilter="day" onDateFilterChange={noop} onExit={noop} />);
    expect(document.querySelectorAll('.display-row')).toHaveLength(27);
    expect(document.querySelector('.display-list')).toHaveClass('display-list-3col');
    expect(screen.getByText('and 3 more')).toBeInTheDocument();
  });

  it('exits on Escape and on the exit button', () => {
    const onExit = vi.fn();
    render(<DisplayMode code="K7M2P" leaderboard={players(4)} dateFilter="day" onDateFilterChange={noop} onExit={onExit} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onExit).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('Exit display mode'));
    expect(onExit).toHaveBeenCalledTimes(2);
  });

  it('passes date filter changes up', () => {
    const onChange = vi.fn();
    render(<DisplayMode code="K7M2P" leaderboard={players(4)} dateFilter="day" onDateFilterChange={onChange} onExit={noop} />);
    fireEvent.click(screen.getByText('Week'));
    expect(onChange).toHaveBeenCalledWith('week');
  });
});
