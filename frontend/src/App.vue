<script setup lang="ts">
import { RouterView } from 'vue-router'
import Nav from './components/Nav.vue'
import Header from './components/Header.vue'
import Footer from './components/Footer.vue'
</script>

<template>
  <aside
    id="nav"
    class="sticky top-0 z-30 w-full bg-white border-b border-slate-200 md:h-screen md:w-64 lg:w-72 md:shrink-0 md:border-b-0 md:border-r md:flex md:flex-col"
  >
    <Nav />
  </aside>

  <div class="flex-1 min-w-0 flex flex-col min-h-screen">
    <header
      id="header"
      class="md:sticky md:top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-4"
    >
      <div class="max-w-7xl mx-auto">
        <Header />
      </div>
    </header>

    <main id="main-container" class="flex-1 px-4 sm:px-6 lg:px-8 py-6">
      <div id="content-container" class="max-w-7xl mx-auto flex flex-col gap-6">
        <RouterView />
      </div>
    </main>

    <footer class="border-t border-slate-200 bg-white px-4 sm:px-6 lg:px-8 py-3">
      <div class="max-w-7xl mx-auto flex justify-center">
        <Footer />
      </div>
    </footer>
  </div>
</template>

<style scoped></style>
