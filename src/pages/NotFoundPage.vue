<script setup>
import EmptyState from '../components/EmptyState.vue'
</script>

<template>
  <div class="container-page py-20">
    <EmptyState icon="?" title="Sayfa bulunamadı" description="Aradığın sayfa taşınmış veya hiç var olmamış olabilir.">
      <RouterLink to="/" class="btn-primary">Ana sayfaya dön</RouterLink>
    </EmptyState>
  </div>
</template>
