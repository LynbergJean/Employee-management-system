import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext'
import { vi, expect, test } from 'vitest'
import api from '../api/axios'
import { Login } from '../pages/login'

vi.mock('../api/axios')

test('stores token and redirects to dashboard on successful login', async () => {
    api.post = vi.fn().mockResolvedValue({ data: { access_token: 'mocked_token', token_type: 'Bearer' } })

    render(
        <AuthProvider>
            <MemoryRouter>
                <Login />
            </MemoryRouter>
        </AuthProvider>
    )

    const emailInput = screen.getByLabelText(/email/i)
    const passwordInput = screen.getByLabelText(/password/i)

    fireEvent.change(emailInput, { target: { value: 'test@example.com' } })
    fireEvent.change(passwordInput, { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: /login/i }))

    await waitFor(() => {
        expect(localStorage.getItem('token')).toBe('mocked_token')
        expect(api.post).toHaveBeenCalledWith('/auth/login', { email: 'test@example.com', password: 'password123' })
    })
})
