import LoginView from '@/views/LoginView.vue'
import LobbyView from '@/views/LobbyView.vue'
import { createRouter, createWebHistory } from 'vue-router'
import SalaView from '@/views/SalaView.vue'


const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
        {
      path: '/sala/:nom',
      name: 'sala',
      component: SalaView,
    },
    {
      path: '/',
      name: 'home', 
      component: LoginView,
    },
    {
      path: '/lobby',
      name: 'lobby',
      component: LobbyView,
    },
  ],
})

export default router
