import LoginView from '@/views/LoginView.vue'
import LobbyView from '@/views/LobbyView.vue'
import SalaView from '@/views/SalaView.vue'
import ErrorView from '@/views/ErrorView.vue'                 
import { createRouter, createWebHistory } from 'vue-router'
import { useClavesStore } from '@/stores/clavesStore'        

//Solo deja pasar a los usuarios registrados
function nomesRegistrats() {
  const clavesStore = useClavesStore();
  if (!clavesStore.clavePrivada) {
    return '/error';
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: LoginView,
    },
    {
      path: '/lobby',
      name: 'lobby',
      component: LobbyView,
      beforeEnter: nomesRegistrats,                           
    },
    {
      path: '/sala',
      name: 'sala',
      component: SalaView,
      beforeEnter: nomesRegistrats,                           
    },
    {
      path: '/error',                                         
      name: 'error',
      component: ErrorView,
    },
  ],
})

export default router