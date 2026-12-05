import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The oldest phones still in use (iPhone 6s / SE 1 stop at iOS 15) must be able to run the app, so the code is compiled for Safari 15.
export default defineConfig({ plugins: [react()], build: { target: ['es2020', 'safari15'], cssTarget: 'safari15' } })
