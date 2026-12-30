<script setup>
defineProps({
  eyebrow: { type: String, default: '' },
  title: { type: String, required: true },
  description: { type: String, default: '' }
})
</script>

<template>
  <div class="container-page pt-7 pb-6">
    <div class="card px-6 py-5 flex flex-wrap items-center justify-between gap-4">
      <div>
        <div v-if="eyebrow" class="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#5A81DB]">
          {{ eyebrow }}
        </div>
        <h1 class="mt-0.5 font-display text-xl sm:text-2xl font-bold text-[#13245B] tracking-tight">{{ title }}</h1>
        <p v-if="description" class="mt-1 text-sm text-slate-500 max-w-2xl">{{ description }}</p>
      </div>
      <div class="flex flex-wrap gap-2"><slot name="actions" /></div>
    </div>
  </div>
</template>
