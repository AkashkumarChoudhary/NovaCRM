import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Select } from './Select';

describe('Select', () => {
  it('renders a labeled native select with options', () => {
    render(
      <Select id="status" label="Status">
        <option value="">All statuses</option>
        <option value="LEAD">LEAD</option>
      </Select>,
    );
    expect(screen.getByLabelText('Status')).toBeInTheDocument();
    expect(screen.getByRole('combobox')).toBeInTheDocument();
  });

  it('shows an error message', () => {
    render(
      <Select id="s" label="Stage" error="Required">
        <option value="">—</option>
      </Select>,
    );
    expect(screen.getByText('Required')).toBeInTheDocument();
  });
});
