<script setup>
defineProps({
  eyebrow: { type: String, default: '' },
  title: { type: String, required: true },
  description: { type: String, default: '' }
})
</script>

<template>
  <div class="container-page pt-10 pb-6">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <div v-if="eyebrow" class="text-[11px] font-mono font-semibold uppercase tracking-wider text-blue-700">{{ eyebrow }}</div>
        <h1 class="mt-1 font-display text-2xl sm:text-3xl font-bold text-navy tracking-tight">{{ title }}</h1>
        <p v-if="description" class="mt-2 text-sm text-slate-500 max-w-2xl">{{ description }}</p>
      </div>
      <div class="flex gap-2"><slot name="actions" /></div>
    </div>
  </div>
</template>
