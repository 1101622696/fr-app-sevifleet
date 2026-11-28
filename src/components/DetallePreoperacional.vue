<template>
  <!-- Detalle de un preoperacional ya registrado. Lo usan el conductor y el panel admin. -->
  <div class="column q-gutter-md">
    <q-card flat bordered>
      <q-card-section>
        <div class="row items-center">
          <div class="col">
            <div class="text-h6">{{ p.vehiculo.placa }}</div>
            <div class="text-caption text-grey-7">
              N.° {{ p.consecutivo }} · {{ fechaHora(p.realizadoEn) }} · {{ p.kilometraje.toLocaleString('es-CO') }} km
            </div>
          </div>
          <q-chip :color="RESULTADOS[p.resultado].color" text-color="white" :icon="RESULTADOS[p.resultado].icono">
            {{ RESULTADOS[p.resultado].texto }}
          </q-chip>
        </div>
        <div class="text-body2 q-mt-sm">{{ p.usuario.nombre }} · C.C. {{ p.usuario.cedula }}</div>
        <div class="text-caption text-grey-7">
          Formato {{ p.formato.codigo }} v{{ p.formato.versionDocumento }}
          <span v-if="p.solicitud"> · Solicitud a {{ p.solicitud.destino }}</span>
        </div>
      </q-card-section>
    </q-card>

    <q-card flat bordered>
      <q-card-section class="text-subtitle1 text-weight-medium">Inspección</q-card-section>
      <q-separator />
      <q-list separator>
        <q-item v-for="s in p.secciones" :key="s.id">
          <q-item-section>
            <q-item-label>
              {{ s.titulo }}
              <q-badge v-if="s.critica" color="negative" outline label="Crítica" class="q-ml-xs" />
            </q-item-label>
            <q-item-label v-if="s.respuesta?.componentes?.length" caption class="text-negative">
              {{ s.respuesta.componentes.join(', ') }}
            </q-item-label>
            <q-item-label v-if="s.respuesta?.nota" caption>{{ s.respuesta.nota }}</q-item-label>
            <q-item-label v-if="s.respuesta?.automatica" caption class="text-grey-7">Marcado por el sistema</q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-chip
              dense
              square
              :color="VALORES[s.respuesta?.valor]?.color ?? 'grey'"
              text-color="white"
              :label="VALORES[s.respuesta?.valor]?.texto ?? '—'"
            />
          </q-item-section>
        </q-item>
      </q-list>
      <q-card-section v-if="p.observaciones">
        <div class="text-caption text-weight-medium">Observaciones</div>
        <div class="text-body2">{{ p.observaciones }}</div>
      </q-card-section>
    </q-card>

    <q-card flat bordered>
      <q-card-section class="text-subtitle1 text-weight-medium">Fotos y firma</q-card-section>
      <q-separator />
      <q-card-section v-if="p.archivo">
        <q-banner rounded class="bg-blue-1">
          Las fotos ya se archivaron en Drive.
          <template #action>
            <q-btn v-if="p.archivo.enlaceDrive" flat no-caps color="primary" label="Abrir PDF" :href="p.archivo.enlaceDrive" target="_blank" />
          </template>
        </q-banner>
      </q-card-section>
      <q-card-section v-else>
        <div class="row q-col-gutter-sm">
          <div v-for="foto in p.fotos" :key="`${foto.tipo}-${foto.orden}`" class="col-6 col-sm-4">
            <q-img :src="foto.url" :ratio="4 / 3" class="rounded-borders cursor-pointer" @click="ampliada = foto">
              <div class="absolute-bottom text-caption q-pa-xs">{{ etiquetaFoto(foto) }}</div>
            </q-img>
          </div>
        </div>
        <div v-if="p.firmaUrl" class="q-mt-md">
          <div class="text-caption text-grey-7">Firma</div>
          <q-img :src="p.firmaUrl" fit="contain" style="max-width: 280px; height: 100px" class="bg-white rounded-borders" />
        </div>
      </q-card-section>
    </q-card>

    <q-card v-if="p.alertas?.length" flat bordered>
      <q-card-section class="text-subtitle1 text-weight-medium">Alertas</q-card-section>
      <q-list>
        <q-item v-for="a in p.alertas" :key="a.id">
          <q-item-section avatar><q-icon name="notification_important" color="negative" /></q-item-section>
          <q-item-section>
            <q-item-label>Falla crítica</q-item-label>
            <q-item-label caption>{{ a.estado === 'pendiente' ? 'Pendiente de atención' : `Atendida: ${a.notaAtencion ?? ''}` }}</q-item-label>
          </q-item-section>
        </q-item>
      </q-list>
    </q-card>

    <q-dialog v-model="hayAmpliada" maximized>
      <q-card class="bg-black column">
        <q-bar class="bg-black text-white">
          <span>{{ ampliada && etiquetaFoto(ampliada) }}</span>
          <q-space />
          <q-btn v-close-popup flat dense icon="close" />
        </q-bar>
        <q-img :src="ampliada?.url" fit="contain" class="col" />
      </q-card>
    </q-dialog>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { RESULTADOS, VALORES, FOTOS_FIJAS } from 'src/utils/preoperacional'
import { fechaHora } from 'src/utils/formato'

const props = defineProps({ preoperacional: { type: Object, required: true } })
const p = computed(() => props.preoperacional)

const ampliada = ref(null)
const hayAmpliada = computed({
  get: () => !!ampliada.value,
  set: (v) => {
    if (!v) ampliada.value = null
  },
})

const etiquetaFoto = (foto) =>
  foto.tipo === 'novedad'
    ? `Novedad ${foto.orden}${foto.nota ? `: ${foto.nota}` : ''}`
    : (FOTOS_FIJAS.find((f) => f.tipo === foto.tipo)?.etiqueta ?? foto.tipo)

defineOptions({ name: 'DetallePreoperacional' })
</script>
