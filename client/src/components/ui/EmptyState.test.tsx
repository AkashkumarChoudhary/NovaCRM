import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Inbox } from 'lucide-react';
import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('renders title, description and action', () => {
    render(
      <EmptyState
        icon={Inbox}
        title="No contacts yet"
        description="Create your first contact to get started."
        action={<button>New contact</button>}
      />,
    );
    expect(screen.getByText('No contacts yet')).toBeInTheDocument();
    expect(screen.getByText('Create your first contact to get started.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New contact' })).toBeInTheDocument();
  });
});
