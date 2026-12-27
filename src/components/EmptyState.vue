<script setup>
defineProps({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  icon: { type: String, default: '◇' }
})
</script>

<template>
  <div class="card border-dashed p-10 text-center">
    <div class="mx-auto w-12 h-12 rounded-xl bg-slate-100 grid place-items-center text-xl text-slate-400">{{ icon }}</div>
    <h3 class="mt-4 font-display font-bold text-navy">{{ title }}</h3>
    <p v-if="description" class="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">{{ description }}</p>
    <div class="mt-5 flex justify-center gap-2"><slot /></div>
  </div>
</template>
