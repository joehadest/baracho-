import Header from './components/Header/Header'
import Hero from './components/Hero/Hero'
import Calculator from './components/Calculator/Calculator'
import Services from './components/Services/Services'
import Projects from './components/Projects/Projects'
import About from './components/About/About'
import Contact from './components/Contact/Contact'
import Footer from './components/Footer/Footer'

const App = () => (
  <>
    <Header />
    <main>
      <Hero />
      <Calculator />
      <Services />
      <Projects />
      <About />
      <Contact />
    </main>
    <Footer />
  </>
)

export default App
