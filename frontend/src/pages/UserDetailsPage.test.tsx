import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import api from '../api/client'
import { AuthProvider } from '../context/AuthContext'
import { LanguageProvider } from '../context/LanguageContext'
import UserDetailsPage from './UserDetailsPage'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const admin = { id: 2, name: 'Alex Lee', email: 'alex@example.com', role: 'Admin' }

function renderPage(checkouts: object[] = []) {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }))
  vi.spyOn(api, 'get').mockImplementation(async (url) => ({
    data: url === '/users/2' ? admin : checkouts,
  }))
  render(
    <MemoryRouter initialEntries={['/en/users/2']}>
      <LanguageProvider routeLanguage="en" onLanguageChange={() => {}}>
        <AuthProvider>
          <Routes>
            <Route path="/:language/users/:userId" element={<UserDetailsPage />} />
          </Routes>
        </AuthProvider>
      </LanguageProvider>
    </MemoryRouter>,
  )
}

it('closes the form of an admin without assignments on cancel', async () => {
  renderPage()
  fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
  expect(screen.getByLabelText('Name')).toHaveValue('Alex Lee')
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
})

it('shows what deleting the user removes', async () => {
  const checkout = (id: number, returnedAt: string | null) => ({
    id,
    checkedOutAt: '2026-01-01T10:00:00Z',
    dueAt: '2026-01-08T10:00:00Z',
    returnedAt,
    note: null,
    equipment: {
      id,
      name: 'Laptop ' + id,
      category: 'Laptop',
      imageUrl: null,
      serialNumber: 'SN' + id,
      status: returnedAt ? 'Available' : 'CheckedOut',
    },
    user: admin,
  })
  renderPage([checkout(1, null), checkout(2, '2026-01-05T10:00:00Z')])
  fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
  expect(screen.getByText('1 asset')).toBeInTheDocument()
  expect(screen.getByText('2 assignments')).toBeInTheDocument()
})
