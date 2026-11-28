<template>
  <q-layout view="hHh lpR fFf">
    <q-page-container>
      <q-page class="q-pa-md">
        <div style="max-width: 760px; margin: 0 auto" class="text-body2">
          <q-btn flat dense no-caps icon="arrow_back" label="Volver" class="q-mb-md" @click="volver" />

          <!--
            BORRADOR TÉCNICO para revisión de la dirección jurídica de Sevicol (Ley 1581 de 2012).
            Los textos entre [CORCHETES] los completa jurídica. Google Play exige que esta página
            esté publicada en una URL pública: con el panel en Render queda en <dominio>/#/privacidad.
          -->
          <div class="text-h5 q-mb-xs">Política de tratamiento de datos personales</div>
          <div class="text-caption text-grey-7 q-mb-lg">App Preoperacionales Sevicol · Versión [FECHA DE APROBACIÓN]</div>

          <p>
            <b>[RAZÓN SOCIAL DE SEVICOL]</b>, NIT [NIT], con domicilio en [DIRECCIÓN], es responsable del tratamiento de los datos
            personales que se recogen con esta aplicación, de acuerdo con la Ley 1581 de 2012 y el Decreto 1377 de 2013.
          </p>

          <div class="text-subtitle1 q-mt-lg">1. Qué datos se recogen</div>
          <ul>
            <li>Identificación y contacto: nombre, cédula, correo y teléfono (vienen del sistema de nómina HRO).</li>
            <li>Inspecciones preoperacionales: respuestas, kilometraje, fotos del vehículo, notas y firma.</li>
            <li>
              <b>Ubicación del celular durante las rondas en moto</b>: posición, velocidad y hora, cada 20 metros aproximadamente,
              <b>solo entre "Iniciar ronda" y "Finalizar ronda"</b>, incluso con la app cerrada o la pantalla apagada.
              Fuera de la ronda la app no recoge la ubicación.
            </li>
            <li>Datos técnicos: versión de la app e identificador para notificaciones.</li>
          </ul>

          <div class="text-subtitle1 q-mt-lg">2. Para qué se usan</div>
          <ul>
            <li>Verificar el estado de los vehículos antes de su uso (seguridad vial, [PESV / NORMA APLICABLE]).</li>
            <li>Registrar los recorridos de las rondas, controlar la velocidad y emitir avisos de exceso.</li>
            <li>Gestionar solicitudes de vehículos, alertas de fallas, vencimientos y mantenimientos.</li>
            <li>Medir el cumplimiento de los preoperacionales frente a los turnos programados.</li>
          </ul>

          <div class="text-subtitle1 q-mt-lg">3. Dónde se guardan y por cuánto tiempo</div>
          <p>
            Los datos se guardan en servidores de proveedores en la nube contratados por la compañía. Las fotos y los recorridos
            se trasladan después de 30 días a un archivo en Google Drive corporativo. Se conservan durante [PLAZO DE RETENCIÓN].
            No se venden ni se comparten con terceros, salvo obligación legal.
          </p>

          <div class="text-subtitle1 q-mt-lg">4. Derechos del titular</div>
          <p>
            Puedes conocer, actualizar, rectificar y pedir la supresión de tus datos, revocar la autorización cuando no exista
            un deber legal o contractual de conservarlos, y presentar quejas ante la Superintendencia de Industria y Comercio.
            Escribe a <b>[CORREO DE PROTECCIÓN DE DATOS]</b>.
          </p>

          <div class="text-subtitle1 q-mt-lg">5. Permisos del celular</div>
          <ul>
            <li><b>Ubicación</b>: para registrar la ronda (ver punto 1).</li>
            <li><b>Cámara</b>: para las fotos del preoperacional.</li>
            <li><b>Notificaciones</b>: avisos de solicitudes y alertas, y el aviso fijo mientras la ronda está activa.</li>
          </ul>

          <p class="text-caption text-grey-7 q-mt-xl">[TEXTO DE AUTORIZACIÓN / ENLACE A LA POLÍTICA GENERAL DE LA COMPAÑÍA]</p>
        </div>
      </q-page>
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()
const volver = () => (window.history.length > 1 ? router.back() : router.push('/login'))

defineOptions({ name: 'PrivacidadPage' })
</script>
