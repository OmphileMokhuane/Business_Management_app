import "./index.css"
import "./css/common.css"
import "./css/dashboard.css"
import "./css/pumps.css"
import "./css/clients.css"
import "./css/quotations.css"
import "./css/invoices.css"
import "./css/reports.css"
import "./css/settings.css"
import App from "./js/core/app.js"
import anime from "animejs"

window.addEventListener("DOMContentLoaded", () => {
  const app = new App()
  window.app = app // For debugging
  window.anime = anime // Make anime.js available globally
})
