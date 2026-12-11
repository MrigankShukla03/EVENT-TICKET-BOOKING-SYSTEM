import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { App } from '../App';

describe('App routing smoke test', () => {
  it('renders the StagePass landing page hero', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('heading', { name: /Unforgettable live events, booked in seconds/i }),
    ).toBeInTheDocument();
  });
});
