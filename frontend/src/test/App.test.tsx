import { render, screen } from '@testing-library/react'
import App from '../App'

describe('App', () => {
  it('renders get started heading', () => {
    render(<App />)
    expect(screen.getByText('Get started')).toBeInTheDocument()
  })
})
