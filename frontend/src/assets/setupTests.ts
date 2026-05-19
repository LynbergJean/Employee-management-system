/// <reference types="@testing-library/jest-dom/vitest" />
import '@testing-library/jest-dom/vitest'
import {afterEach, vi} from 'vitest'

afterEach( () => {
    localStorage.clear()
    vi.restoreAllMocks()
})

