<template>
  <q-page class="q-pa-md">
    <div v-if="b" style="max-width: 640px; margin: 0 auto">
      <!-- Avance -->
      <div class="row items-center q-mb-sm">
        <div class="text-subtitle1 text-weight-medium col">{{ PASOS[b.paso - 1] }}</div>
        <div class="text-caption text-grey-7">Paso {{ b.paso }} de {{ PASOS.length }}</div>
      </div>
      <q-linear-progress :value="b.paso / PASOS.length" rounded size="6px" class="q-mb-md" />

      <!-- Sin datos descargados no se puede armar el formulario -->
      <q-banner v-if="!catalogos.tieneDatos" rounded class="bg-orange-1 q-mb-md">
        Aún no hay vehículos ni formularios guardados en el celular. Conéctate a internet una vez para descargarlos.
        <template #action>
          <q-btn flat no-caps label="Descargar" :loading="catalogos.actualizando" @click="catalogos.actualizar({ forzar: true })" />
        </template>
      </q-banner>

      <!-- ========== PASO 1: Vehículo y kilometraje ========== -->
      <div v-show="b.paso === 1" class="column q-gutter-md">
        <q-select
          :model-value="b.vehiculoId"
          :options="opcionesVehiculo"
          emit-value
          map-options
          use-input
          input-debounce="0"
          outlined
          label="Placa del vehículo"
          hint="Escribe parte de la placa"
          @filter="filtrarVehiculos"
          @update:model-value="elegirVehiculo"
        >
          <template #no-option>
            <q-item><q-item-section class="text-grey">No se encontró esa placa</q-item-section></q-item>
          </template>
        </q-select>

        <template v-if="vehiculo">
          <q-card flat bordered>
            <q-card-section class="row items-center no-wrap">
              <q-icon :name="vehiculo.tipo === 'moto' ? 'two_wheeler' : 'directions_car'" size="32px" color="primary" />
              <div class="q-ml-md">
                <div class="text-subtitle1 text-weight-medium">{{ vehiculo.placa }}</div>
                <div class="text-caption text-grey-7">
                  {{ vehiculo.tipo === 'moto' ? 'Moto' : 'Carro' }} · {{ [vehiculo.marca, vehiculo.modelo].filter(Boolean).join(' ') || 'Sin marca' }}
                  <span v-if="vehiculo.sucursal"> · {{ vehiculo.sucursal.nombre }}</span>
                </div>
              </div>
            </q-card-section>
          </q-card>

          <q-banner v-if="vencidos.length" rounded class="bg-red-1 text-negative">
            <template #avatar><q-icon name="gpp_bad" /></template>
            Documento vencido: {{ vencidos.join(', ') }}. La sección de documentación quedará marcada como "No cumple".
          </q-banner>

          <!-- Aviso al siguiente conductor -->
          <q-banner v-for="falla in fallasAbiertas" :key="falla.alertaId" rounded class="bg-orange-1">
            <template #avatar><q-icon name="warning" color="orange-9" /></template>
            <b>Falla crítica sin atender</b>, reportada {{ fechaHora(falla.reportadaEn) }}
            <span v-if="falla.reportadaPor"> por {{ falla.reportadaPor }}</span>:
            {{ falla.fallas.map((f) => `${f.titulo} (${f.componentes.join(', ')})`).join('; ') }}. Revísala con atención.
          </q-banner>

          <!-- Carros: solicitud aprobada (opcional) -->
          <template v-if="vehiculo.tipo === 'carro'">
            <q-select
              v-if="solicitudesDelVehiculo.length"
              v-model="b.solicitudId"
              :options="solicitudesDelVehiculo"
              emit-value
              map-options
              clearable
              outlined
              label="Solicitud aprobada"
              hint="Se vincula a este preoperacional"
            />
            <q-banner v-else rounded dense class="bg-grey-2 text-grey-8">
              No tienes una solicitud aprobada para este carro. Puedes continuar igual.
            </q-banner>
          </template>

          <q-input
            v-model.number="b.kilometraje"
            type="number"
            inputmode="numeric"
            outlined
            label="Kilometraje actual"
            suffix="km"
            :hint="vehiculo.ultimoKilometraje != null ? `Último reportado: ${vehiculo.ultimoKilometraje.toLocaleString('es-CO')} km` : 'Lee el odómetro del vehículo'"
          />
        </template>
      </div>

      <!-- ========== PASO 2: Inspección ========== -->
      <div v-if="b.paso === 2 && plantilla" class="column q-gutter-md">
        <div class="text-caption text-grey-7">
          {{ respondidas }} de {{ preguntas.length }} secciones · Formato {{ plantilla.codigo }} v{{ plantilla.versionDocumento }}
        </div>
        <PreguntaInspeccion
          v-for="pregunta in preguntas"
          :key="pregunta.id"
          v-model="b.respuestas[pregunta.id]"
          :pregunta="pregunta"
          :bloqueo="bloqueoDe(pregunta)"
        />
      </div>

      <!-- ========== PASO 3: Fotos ========== -->
      <div v-show="b.paso === 3" class="column q-gutter-md">
        <div class="text-body2 text-grey-8">Toma las 4 fotos del vehículo completo.</div>
        <div class="row q-col-gutter-sm">
          <div v-for="foto in FOTOS_FIJAS" :key="foto.tipo" class="col-6">
            <FotoSlot :etiqueta="foto.etiqueta" :icono="foto.icono" :ruta="b.fotos[foto.tipo]" @tomar="tomarFotoFija(foto.tipo)" />
          </div>
        </div>

        <q-separator />
        <div>
          <div class="text-subtitle2">Fotos de novedad (opcional)</div>
          <div class="text-caption text-grey-7">Si algo está mal (un golpe, una pieza rota), tómale una foto de cerca.</div>
        </div>
        <q-card v-for="novedad in b.novedades" :key="novedad.id" flat bordered>
          <q-card-section horizontal>
            <div style="width: 40%"><FotoSlot etiqueta="Novedad" :ruta="novedad.ruta" @tomar="() => {}" /></div>
            <q-card-section class="col q-pa-sm">
              <q-input v-model="novedad.nota" dense outlined autogrow maxlength="300" label="¿Qué muestra la foto?" />
              <q-btn flat dense no-caps color="negative" icon="delete" label="Quitar" class="q-mt-xs" @click="borrador.quitarNovedad(novedad.id)" />
            </q-card-section>
          </q-card-section>
        </q-card>
        <q-btn
          v-if="b.novedades.length < MAX_NOVEDADES"
          outline
          no-caps
          icon="add_a_photo"
          :label="`Agregar foto de novedad (${b.novedades.length}/${MAX_NOVEDADES})`"
          :loading="procesandoFoto"
          @click="agregarNovedad"
        />
      </div>

      <!-- ========== PASO 4: Observaciones y firma ========== -->
      <!-- v-if (no v-show): el lienzo de la firma debe medirse cuando está visible -->
      <div v-if="b.paso === 4" class="column q-gutter-md">
        <q-input
          v-model="b.observaciones"
          type="textarea"
          autogrow
          outlined
          maxlength="1000"
          label="Observaciones (opcional)"
        />
        <div>
          <div class="text-subtitle2 q-mb-xs">Firma de quien inspecciona</div>
          <div v-if="b.firmaRuta && !refirmando">
            <q-img :src="firmaUrl" fit="contain" style="height: 140px" class="bg-white rounded-borders" />
            <q-btn flat dense no-caps icon="edit" label="Firmar de nuevo" class="q-mt-xs" @click="refirmando = true" />
          </div>
          <FirmaPad v-else ref="firmaPad" />
        </div>
      </div>

      <!-- ========== PASO 5: Resumen ========== -->
      <div v-if="b.paso === 5 && vehiculo && plantilla" class="column q-gutter-md">
        <q-banner rounded :class="`bg-${RESULTADOS[resultado.resultado].color} text-white`">
          <template #avatar><q-icon :name="RESULTADOS[resultado.resultado].icono" /></template>
          <div class="text-subtitle1">{{ RESULTADOS[resultado.resultado].texto }}</div>
          <div v-if="resultado.resultado === 'no_conforme'" class="text-caption">
            Hay fallas críticas. Se registrará y el administrador recibirá una alerta. La operación no se bloquea.
          </div>
        </q-banner>

        <q-list bordered separator class="rounded-borders bg-white">
          <q-item>
            <q-item-section>Vehículo</q-item-section>
            <q-item-section side>{{ vehiculo.placa }}</q-item-section>
          </q-item>
          <q-item>
            <q-item-section>Kilometraje</q-item-section>
            <q-item-section side>{{ Number(b.kilometraje).toLocaleString('es-CO') }} km</q-item-section>
          </q-item>
          <q-item v-for="p in preguntasConFalla" :key="p.id">
            <q-item-section>
              <q-item-label>{{ p.titulo }}</q-item-label>
              <q-item-label caption class="text-negative">{{ b.respuestas[p.id].componentes.join(', ') }}</q-item-label>
            </q-item-section>
            <q-item-section side><q-chip dense square color="negative" text-color="white" label="NC" /></q-item-section>
          </q-item>
          <q-item>
            <q-item-section>Fotos</q-item-section>
            <q-item-section side>{{ 4 + b.novedades.length }}</q-item-section>
          </q-item>
        </q-list>

        <div class="text-caption text-grey-7">
          Al guardar, el preoperacional queda en el celular y se envía solo apenas haya señal.
        </div>
      </div>

      <!-- Navegación -->
      <div class="row q-gutter-sm q-mt-lg">
        <q-btn v-if="b.paso > 1" outline no-caps icon="arrow_back" label="Atrás" class="col" @click="b.paso--" />
        <q-btn
          v-if="b.paso < PASOS.length"
          unelevated
          no-caps
          color="primary"
          icon-right="arrow_forward"
          label="Siguiente"
          class="col"
          :loading="avanzando"
          @click="siguiente"
        />
        <q-btn
          v-else
          unelevated
          no-caps
          color="positive"
          icon="save"
          label="Guardar y enviar"
          class="col"
          :loading="guardando"
          @click="guardar"
        />
      </div>
      <div class="text-center q-mt-md">
        <q-btn flat dense no-caps size="sm" color="grey-7" label="Descartar este preoperacional" @click="confirmarDescartar" />
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { api } from 'src/services/api'
import { tomarFoto } from 'src/services/camara'
import { useBorradorPreoperacionalStore } from 'src/stores/borradorPreoperacional'
import { useCatalogosStore } from 'src/stores/catalogos'
import { useRedStore } from 'src/stores/red'
import useVistaPrevia from 'src/composables/useVistaPrevia'
import PreguntaInspeccion from 'components/preoperacional/PreguntaInspeccion.vue'
import FotoSlot from 'components/preoperacional/FotoSlot.vue'
import FirmaPad from 'components/FirmaPad.vue'
import { FOTOS_FIJAS, MAX_NOVEDADES, RESULTADOS, documentosVencidos, calcularResultado } from 'src/utils/preoperacional'
import { fechaHora } from 'src/utils/formato'

const PASOS = ['Vehículo', 'Inspección', 'Fotos', 'Firma', 'Resumen']

const $q = useQuasar()
const router = useRouter()
const borrador = useBorradorPreoperacionalStore()
const catalogos = useCatalogosStore()
const red = useRedStore()

const b = computed(() => borrador.borrador)
const vehiculo = computed(() => (b.value?.vehiculoId ? catalogos.vehiculoPorId.get(b.value.vehiculoId) : null))
const plantilla = computed(() => (vehiculo.value ? catalogos.plantillaDe(vehiculo.value.tipo) : null))
const preguntas = computed(() => [...(plantilla.value?.preguntas ?? [])].sort((x, y) => x.orden - y.orden))
const vencidos = computed(() => documentosVencidos(vehiculo.value))

// Guardar en el celular cada cambio (por si Android cierra la app al abrir la cámara)
watch(b, () => borrador.persistirLuego(), { deep: true })

// ---------------------------------------------------------------------
// Inicio: continuar un borrador o empezar uno nuevo
// ---------------------------------------------------------------------
onMounted(async () => {
  catalogos.actualizar()
  const guardado = await borrador.leerGuardado()
  if (!guardado) {
    borrador.nuevo()
    return
  }
  borrador.restaurar(guardado)
  const placa = catalogos.vehiculoPorId.get(guardado.vehiculoId)?.placa
  $q.dialog({
    title: 'Preoperacional sin terminar',
    message: `Tienes uno empezado${placa ? ` de ${placa}` : ''} ${fechaHora(guardado.creadoEn)}. ¿Lo continúas?`,
    persistent: true,
    ok: { label: 'Continuar', color: 'primary', unelevated: true },
    cancel: { label: 'Empezar de nuevo', flat: true },
  }).onCancel(async () => {
    await borrador.descartar()
    borrador.nuevo()
  })
})

// ---------------------------------------------------------------------
// Paso 1
// ---------------------------------------------------------------------
const filtroPlaca = ref('')
const opcionesVehiculo = computed(() =>
  catalogos.vehiculos
    .filter((v) => !filtroPlaca.value || v.placa.includes(filtroPlaca.value))
    .slice(0, 50)
    .map((v) => ({ value: v.id, label: `${v.placa} · ${v.tipo === 'moto' ? 'Moto' : 'Carro'}${v.marca ? ` · ${v.marca}` : ''}` })),
)
const filtrarVehiculos = (texto, actualizar) => {
  actualizar(() => {
    filtroPlaca.value = texto.toUpperCase().replace(/[^A-Z0-9]/g, '')
  })
}

const fallasAbiertas = ref([])

const solicitudesDelVehiculo = computed(() =>
  catalogos.solicitudes
    .filter((s) => s.vehiculoAsignado?.id === b.value?.vehiculoId)
    .map((s) => ({ value: s.id, label: `${s.destino} · ${fechaHora(s.fechaRequerida)}` })),
)

// La documentación vencida se marca sola como No cumple
const aplicarDocumentos = () => {
  const p = preguntas.value.find((q) => q.validacionAutomatica === 'documentos')
  if (!p || vencidos.value.length === 0) return
  const actual = b.value.respuestas[p.id] ?? {}
  b.value.respuestas[p.id] = {
    valor: 'NC',
    componentes: [...new Set([...(actual.componentes ?? []), ...vencidos.value.filter((d) => p.componentes.includes(d))])],
    nota: actual.nota || `Vencido según el sistema: ${vencidos.value.join(', ')}`,
  }
}

const bloqueoDe = (pregunta) =>
  pregunta.validacionAutomatica === 'documentos' && vencidos.value.length
    ? `Marcado por el sistema: ${vencidos.value.join(', ')} vencido`
    : null

const elegirVehiculo = async (id) => {
  if (id === b.value.vehiculoId) return
  b.value.vehiculoId = id
  b.value.respuestas = {}
  b.value.solicitudId = null
  b.value.plantillaId = plantilla.value?.id ?? null
  aplicarDocumentos()
  if (solicitudesDelVehiculo.value.length === 1) b.value.solicitudId = solicitudesDelVehiculo.value[0].value

  fallasAbiertas.value = []
  if (red.conectado) {
    try {
      const { data } = await api.get(`/preoperacionales/vehiculo/${id}/estado`)
      fallasAbiertas.value = data.fallasAbiertas
    } catch {
      // sin señal: se sigue sin el aviso
    }
  }
}

// ---------------------------------------------------------------------
// Paso 3: fotos
// ---------------------------------------------------------------------
const procesandoFoto = ref(false)

const capturar = async (accion) => {
  procesandoFoto.value = true
  try {
    const blob = await tomarFoto()
    if (blob) await accion(blob)
  } catch (error) {
    $q.notify({ type: 'negative', message: 'No se pudo tomar la foto', caption: error.message })
  } finally {
    procesandoFoto.value = false
  }
}

const tomarFotoFija = (tipo) => capturar((blob) => borrador.guardarFoto(tipo, blob))
const agregarNovedad = () => capturar((blob) => borrador.agregarNovedad(blob))

// ---------------------------------------------------------------------
// Paso 4: firma
// ---------------------------------------------------------------------
const firmaPad = ref(null)
const refirmando = ref(false)
const firmaUrl = useVistaPrevia(computed(() => b.value?.firmaRuta), 'image/png')

// ---------------------------------------------------------------------
// Validación de cada paso
// ---------------------------------------------------------------------
const respondidas = computed(() => preguntas.value.filter((p) => b.value.respuestas[p.id]?.valor).length)
const preguntasConFalla = computed(() => preguntas.value.filter((p) => b.value.respuestas[p.id]?.valor === 'NC'))
const resultado = computed(() =>
  calcularResultado(preguntas.value, b.value.respuestas, {
    observaciones: b.value.observaciones,
    hayNovedades: b.value.novedades.length > 0,
  }),
)

const avisar = (mensaje) => {
  $q.notify({ type: 'warning', message: mensaje })
  return false
}

const confirmar = (titulo, mensaje) =>
  new Promise((resolve) => {
    $q.dialog({ title: titulo, message: mensaje, cancel: { label: 'Corregir', flat: true }, ok: { label: 'Sí, continuar' } })
      .onOk(() => resolve(true))
      .onCancel(() => resolve(false))
      .onDismiss(() => resolve(false))
  })

const validarPaso = async () => {
  const actual = b.value
  if (actual.paso === 1) {
    if (!vehiculo.value) return avisar('Elige el vehículo')
    if (!plantilla.value) return avisar('No hay formulario guardado para este tipo de vehículo. Conéctate para descargarlo.')
    const km = Number(actual.kilometraje)
    if (!Number.isInteger(km) || km < 0 || km > 2000000) return avisar('Escribe el kilometraje (número entero)')
    const ultimo = vehiculo.value.ultimoKilometraje
    if (ultimo != null && km < ultimo) {
      return confirmar('Kilometraje menor', `El último reportado fue ${ultimo.toLocaleString('es-CO')} km y escribiste ${km.toLocaleString('es-CO')} km. ¿Es correcto?`)
    }
    if (ultimo != null && km - ultimo > 5000) {
      return confirmar('Kilometraje muy alto', `Son ${(km - ultimo).toLocaleString('es-CO')} km más que el último reporte. ¿Es correcto?`)
    }
    actual.plantillaId = plantilla.value.id
  }
  if (actual.paso === 2) {
    const sinResponder = preguntas.value.filter((p) => !actual.respuestas[p.id]?.valor)
    if (sinResponder.length) return avisar(`Falta responder: ${sinResponder.map((p) => p.titulo).join(', ')}`)
    const ncSinComponente = preguntas.value.filter(
      (p) => actual.respuestas[p.id].valor === 'NC' && p.componentes.length && !actual.respuestas[p.id].componentes?.length,
    )
    if (ncSinComponente.length) return avisar(`Indica qué falla en: ${ncSinComponente.map((p) => p.titulo).join(', ')}`)
  }
  if (actual.paso === 3) {
    const faltan = FOTOS_FIJAS.filter((f) => !actual.fotos[f.tipo])
    if (faltan.length) return avisar(`Falta la foto: ${faltan.map((f) => f.etiqueta.toLowerCase()).join(', ')}`)
  }
  if (actual.paso === 4) {
    const necesitaFirma = !actual.firmaRuta || refirmando.value
    if (necesitaFirma) {
      if (!firmaPad.value || firmaPad.value.estaVacia()) return avisar('Firma en el recuadro')
      await borrador.guardarFirma(await firmaPad.value.obtenerBlob())
      refirmando.value = false
    }
  }
  return true
}

const avanzando = ref(false)
const siguiente = async () => {
  avanzando.value = true
  try {
    if (await validarPaso()) {
      b.value.paso++
      window.scrollTo({ top: 0 })
    }
  } finally {
    avanzando.value = false
  }
}

// ---------------------------------------------------------------------
// Guardar
// ---------------------------------------------------------------------
const guardando = ref(false)
const guardar = async () => {
  guardando.value = true
  try {
    await borrador.finalizar({ vehiculo: vehiculo.value, plantilla: plantilla.value })
    $q.notify({
      type: 'positive',
      message: 'Preoperacional guardado',
      caption: red.conectado ? 'Enviando...' : 'Se enviará apenas haya señal',
    })
    // Moto sin GPS físico: el siguiente paso natural es la ronda
    if (vehiculo.value.tipo === 'moto' && !vehiculo.value.tieneGpsFisico) {
      router.replace({ path: '/app/ronda', query: { vehiculo: vehiculo.value.id } })
    } else {
      router.replace('/app/historial')
    }
  } catch (error) {
    $q.notify({ type: 'negative', message: 'No se pudo guardar', caption: error.message })
  } finally {
    guardando.value = false
  }
}

const confirmarDescartar = () => {
  $q.dialog({
    title: 'Descartar preoperacional',
    message: 'Se borrarán las respuestas y las fotos de este preoperacional. ¿Seguro?',
    cancel: { label: 'Cancelar', flat: true },
    ok: { label: 'Descartar', color: 'negative' },
  }).onOk(async () => {
    await borrador.descartar()
    router.replace('/app')
  })
}

defineOptions({ name: 'PreoperacionalPage' })
</script>
