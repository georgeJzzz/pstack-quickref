import DefaultTheme from 'vitepress/theme'
import SplitNav from './components/SplitNav.vue'
import './styles/tokens.css'
import './styles/base.css'
import './styles/interactive.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('SplitNav', SplitNav)
  }
}
