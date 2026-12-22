import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import api from '../api/client'
import { AuthProvider } from '../context/AuthContext'
import { LanguageProvider } from '../context/LanguageContext'
import UserDetailsPage from './UserDetailsPage'

it('closes the form of an admin without assignments on cancel', async () => {
  const admin = { id: 2, name: 'Alex Lee', email: 'alex@example.com', role: 'Admin' }
  vi.spyOn(api, 'get').mockImplementation(async (url) => ({
    data: url === '/users/2' ? admin : [],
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
  fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
  expect(screen.getByLabelText('Name')).toHaveValue('Alex Lee')
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
})
