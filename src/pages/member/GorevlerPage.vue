<script setup>
import PageHeader from '../../components/PageHeader.vue'
import JiraWorkspace from '../../components/jira/JiraWorkspace.vue'
</script>

<template>
  <PageHeader
    eyebrow="Üye alanı"
    title="Görevler ve İş Yönetimi"
    description="Tüm projelerin Kanban panosu, sprint planlaması, yol haritası ve ekip iş yükü tek ekranda."
  />
  <div class="container-page pb-14">
    <JiraWorkspace />
  </div>
</template>
