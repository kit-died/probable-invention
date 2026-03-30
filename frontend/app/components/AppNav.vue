<template>
  <nav style="background:var(--primary);color:white;box-shadow:0 2px 4px rgba(0,0,0,0.15);">
    <div class="container" style="display:flex;align-items:center;gap:2rem;height:56px;">
      <NuxtLink to="/" style="font-weight:700;font-size:1.15rem;color:white;">📅 Social Planner</NuxtLink>
      <NuxtLink to="/" :class="['nav-link', $route.path === '/' && 'active']">Schedule</NuxtLink>
      <NuxtLink to="/content" :class="['nav-link', $route.path.startsWith('/content') && 'active']">Content Library</NuxtLink>
      <NuxtLink to="/agents" :class="['nav-link', $route.path.startsWith('/agents') && 'active']">Agents</NuxtLink>
    </div>
  </nav>
</template>

<style scoped>
.nav-link { color: rgba(255,255,255,0.8); font-size:0.9rem; padding:0.3rem 0; border-bottom: 2px solid transparent; transition:all 0.15s; }
.nav-link.active, .nav-link:hover { color:white; border-bottom-color:white; }
</style>
