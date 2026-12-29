import { hydrate, render } from 'preact'
import App from './App'
import './index.css'

const root = document.getElementById('root')

// Em produção o HTML já vem pronto; em desenvolvimento a página nasce aqui
if (root.firstElementChild) hydrate(<App />, root)
else render(<App />, root)
