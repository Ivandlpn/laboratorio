/* PORTAL MDC � copia p�blica sin datos personales ni direcciones internas */
window.PORTAL_DATA = {
  "meta": {
    "portalTitle": "PORTAL MDC · Base de Mantenimiento Monforte del Cid — Ineco",
    "unitName": "PORTAL MDC",
    "unitLocation": "Base de Mantenimiento · Monforte del Cid",
    "unitCode": "MDC",
    "corridor": "LAV Monforte del Cid – Murcia · LAV Este",
    "sourceUrl": "https://inecospain.sharepoint.com/sites/MONMUR",
    "documentsUrl": "https://inecospain.sharepoint.com/sites/MONMUR/Documentos%20compartidos/Forms/AllItems.aspx",
    "recycleBinUrl": "https://inecospain.sharepoint.com/sites/MONMUR/_layouts/15/AdminRecycleBin.aspx",
    "groupMembersCount": 15,
    "version": "5.4",
    "lastUpdated": "2026-12-16"
  },
  "hero": {
    "eyebrow": "INECO · LAV ESTE",
    "title": "PORTAL MDC",
    "subtitle": "Base de Mantenimiento · Monforte del Cid"
  },
  "quickAccessBar": [
    {
      "id": "qa-oficina",
      "title": "Impresora / Escáner",
      "url": "http://10.112.175.19/wcd/print.xml",
      "icon": "printer",
      "badge": "LAN",
      "external": true,
      "links": [
        {
          "title": "Impresora",
          "url": "http://10.112.175.19/wcd/print.xml",
          "icon": "printer"
        },
        {
          "title": "Escáner",
          "url": "http://10.112.175.19/wcd/box_login.xml",
          "icon": "scanner"
        }
      ]
    },
    {
      "id": "qa-pwd-adif",
      "title": "Contraseña PIDAME / ADIF",
      "url": "https://adif.okta.com/signin/forgot-password",
      "icon": "key",
      "badge": "Okta",
      "external": true
    }
  ],
  "navigation": [
    {
      "label": "Recursos",
      "href": "#recursos",
      "external": false
    },
    {
      "label": "Tiempo",
      "href": "#meteorologia",
      "external": false
    },
    {
      "label": "Equipo",
      "href": "#equipo",
      "external": false
    },
    {
      "label": "Ubicación",
      "href": "#ubicacion",
      "external": false
    },
    {
      "label": "Calendario",
      "href": "#eventos",
      "external": false
    },
    {
      "label": "Repositorio",
      "href": "#repositorio",
      "external": false
    },
    {
      "label": "Contactos H24",
      "href": "#contactos",
      "external": false
    }
  ],
  "sections": [
    {
      "id": "recorridos",
      "title": "Infra y Vía",
      "shortDesc": "Visores, PKs y circulaciones",
      "description": "Visores cartográficos, cálculo de PK y circulaciones para inspecciones y recorridos en el ámbito ALBALI / MDC.",
      "icon": "railTrack",
      "accent": "cyan",
      "items": [
        {
          "id": "rec-pk-trayectos",
          "title": "PK TRAYECTOS",
          "description": "Consulta rápida de puntos kilométricos y trayectos de referencia de la Base de Monforte del Cid.",
          "url": "https://inecospain.sharepoint.com/sites/MONMUR/SitePages/PK%20trayectos%20-%20Base%20de%20Monforte%20del%20Cid.html",
          "icon": "mapPin",
          "subgroup": "Visores y PK",
          "badgeType": "SharePoint",
          "code": "PK",
          "sourceType": "sharepoint",
          "tags": [
            "PK",
            "Recorridos",
            "Vía",
            "Monforte"
          ],
          "featured": true
        },
        {
          "id": "rec-visor-lav-este",
          "title": "Visor Global LAV ESTE | Mantenimiento de Infraestructura",
          "description": "Visor cartográfico integral de toda la LAV Este para apoyo al mantenimiento de infraestructura.",
          "url": "https://visorlaveste.web.app/",
          "icon": "globe",
          "subgroup": "Visores y PK",
          "badgeType": "App Web",
          "code": "LAV ESTE",
          "sourceType": "tool",
          "tags": [
            "Visor",
            "LAV Este",
            "Infraestructura"
          ]
        },
        {
          "id": "rec-pk-cercano",
          "title": "Mi PK",
          "description": "Localiza el punto kilométrico ferroviario más cercano a tu posición GPS actual desde móvil o tablet.",
          "url": "https://mipk.netlify.app/",
          "icon": "locateFixed",
          "subgroup": "Visores y PK",
          "badgeType": "App Web",
          "code": "GPS · PK",
          "sourceType": "tool",
          "tags": [
            "PK",
            "GPS",
            "Campo",
            "Monforte"
          ],
          "featured": true
        },
        {
          "id": "rec-mutua",
          "title": "Mutua",
          "description": "Instrucciones en caso de accidente laboral (MC MUTUAL) y teléfonos de urgencias.",
          "url": "https://inecospain.sharepoint.com/sites/MONMUR/SiteAssets/SitePages/Home/Mutua.png?web=1",
          "icon": "medicalCross",
          "subgroup": "Circulación, Didáctica y PRL",
          "badgeType": "PRL · Modal",
          "code": "MC MUTUAL",
          "modalType": "mutua",
          "sourceType": "doc",
          "tags": [
            "Mutua",
            "PRL",
            "Emergencias",
            "Salud",
            "MC MUTUAL"
          ]
        }
      ]
    },
    {
      "id": "operaciones",
      "title": "Circulación",
      "shortDesc": "CRC Albacete, horarios y SISAC H24",
      "description": "Mallas e información del CRC Albacete, horarios de operadores (Iryo, Ouigo, Renfe) y seguimiento en tiempo real SISAC H24 / PowerBI.",
      "icon": "activity",
      "accent": "red",
      "items": [
        {
          "id": "crc-ultima-malla",
          "title": "ÚLTIMA MALLA",
          "description": "Descarga directa de la última malla gráfica de circulación Bif. Albacete – Alicante.",
          "url": "http://segurcir.adif.es/GLAV/mallas/doc/Malla_Bif_Albacete-Alicante.pdf",
          "icon": "activity",
          "subgroup": "CRC Albacete",
          "badgeType": "PDF",
          "code": "MALLA",
          "sourceType": "doc",
          "tags": [
            "CRC",
            "Malla",
            "Albacete",
            "Circulación"
          ],
          "featured": true
        },
        {
          "id": "crc-directorio",
          "title": "DIRECTORIO (CRC Albacete)",
          "description": "Directorio operativo y teléfonos de puestos de mando en el ámbito LAV Este.",
          "url": "http://segurcir.adif.es/GLAV/AVEste/presenta/directorio.htm",
          "icon": "phoneCall",
          "subgroup": "CRC Albacete",
          "badgeType": "ADIF",
          "sourceType": "web",
          "tags": [
            "CRC",
            "Directorio",
            "Teléfonos",
            "LAV Este"
          ]
        },
        {
          "id": "crc-info",
          "title": "INFO (CRC Albacete)",
          "description": "Portal informativo operativo de la línea LAV Este en la intranet de Seguridad en la Circulación.",
          "url": "http://segurcir.adif.es/GLAV/AVEste/AVEste.htm",
          "icon": "radio",
          "subgroup": "CRC Albacete",
          "badgeType": "ADIF",
          "sourceType": "web",
          "tags": [
            "CRC",
            "LAV Este",
            "ADIF"
          ]
        },
        {
          "id": "crc-info-circulacion",
          "title": "INFO CIRCULACIÓN",
          "description": "Hoja de cálculo operativa con información de circulaciones del tramo de la Base MDC.",
          "url": "https://inecospain.sharepoint.com/sites/MONMUR/Documentos%20compartidos/15%20Circulaciones/INFO%20CIRCULACI%C3%93N.xlsm?web=1",
          "icon": "fileSpreadsheet",
          "subgroup": "CRC Albacete",
          "badgeType": "Excel",
          "code": "XLSM",
          "sourceType": "sharepoint",
          "tags": [
            "CRC",
            "Circulaciones",
            "Excel"
          ]
        },
        {
          "id": "hor-iryo",
          "title": "IRYO (Horarios)",
          "description": "Cuadro de horarios vigente de circulaciones de trenes Iryo en el corredor.",
          "url": "https://adif365.sharepoint.com/:x:/r/sites/cisac/_layouts/15/Doc.aspx?sourcedoc=%7b03A81681-4133-446F-9BDB-F30A6C80EDF2%7d&file=HORARIO%2027032025_01062025%201.xlsx&action=default&mobileredirect=true",
          "icon": "clock",
          "subgroup": "Horarios Operadores",
          "badgeType": "Excel",
          "code": "IRYO",
          "sourceType": "sharepoint",
          "tags": [
            "Horarios",
            "Iryo",
            "Trenes"
          ]
        },
        {
          "id": "hor-ouigo",
          "title": "OUIGO (Horarios)",
          "description": "Plan de transporte y horarios publicados para circulaciones Ouigo.",
          "url": "https://adif365.sharepoint.com/sites/cisac/Documentos%20compartidos/Forms/AllItems.aspx?id=/sites/cisac/Documentos%20compartidos/Informaci%C3%B3n%20de%20trenes/Horarios/Horarios%20Ouigo/PdT%20OUIGO%20-%20HS2025%20mayo.pdf&parent=/sites/cisac/Documentos%20compartidos/Informaci%C3%B3n%20de%20trenes/Horarios/Horarios%20Ouigo",
          "icon": "clock",
          "subgroup": "Horarios Operadores",
          "badgeType": "PDF",
          "code": "OUIGO",
          "sourceType": "sharepoint",
          "tags": [
            "Horarios",
            "Ouigo",
            "Trenes"
          ]
        },
        {
          "id": "hor-renfe",
          "title": "RENFE (Horarios)",
          "description": "Horarios oficiales Renfe del corredor Madrid – Alicante para consulta de paso de trenes.",
          "url": "https://adif365.sharepoint.com/sites/cisac/Documentos%20compartidos/Forms/AllItems.aspx?id=/sites/cisac/Documentos%20compartidos/Informaci%C3%B3n%20de%20trenes/Horarios/Horarios%20Renfe/Madrid%20-%20Alicante%2c%20desde%20%20%203mar25.pdf&parent=/sites/cisac/Documentos%20compartidos/Informaci%C3%B3n%20de%20trenes/Horarios/Horarios%20Renfe",
          "icon": "clock",
          "subgroup": "Horarios Operadores",
          "badgeType": "PDF",
          "code": "RENFE",
          "sourceType": "sharepoint",
          "tags": [
            "Horarios",
            "Renfe",
            "Trenes"
          ]
        },
        {
          "id": "sisac-home",
          "title": "SISAC",
          "description": "Portal de Información de Servicios a Clientes y seguimiento de operaciones H24 de ADIF.",
          "url": "https://adif365.sharepoint.com/sites/cisac",
          "icon": "radio",
          "subgroup": "SISAC H24",
          "badgeType": "SharePoint",
          "code": "H24",
          "sourceType": "sharepoint",
          "tags": [
            "SISAC",
            "H24",
            "ADIF",
            "Operaciones"
          ]
        },
        {
          "id": "sisac-incidencias",
          "title": "INCIDENCIAS EN CURSO",
          "description": "Carpeta H24 con el seguimiento actualizado de incidencias activas en la red.",
          "url": "https://adif365.sharepoint.com/:f:/r/sites/cisac/Documentos%20compartidos/Operaciones%20H24/Incidencias%20en%20curso?csf=1&web=1&e=p5P4oj",
          "icon": "alertTriangle",
          "subgroup": "SISAC H24",
          "badgeType": "SharePoint",
          "code": "H24",
          "sourceType": "sharepoint",
          "tags": [
            "SISAC",
            "Incidencias",
            "H24",
            "Emergencias"
          ],
          "featured": true
        },
        {
          "id": "sisac-horarios-folder",
          "title": "HORARIOS (Carpeta SISAC)",
          "description": "Repositorio completo de horarios de todos los operadores ferroviarios en SISAC.",
          "url": "https://adif365.sharepoint.com/:f:/r/sites/cisac/Documentos%20compartidos/Informaci%c3%b3n%20de%20trenes/Horarios?csf=1&web=1&e=xD35Ea",
          "icon": "folderOpen",
          "subgroup": "SISAC H24",
          "badgeType": "SharePoint",
          "sourceType": "sharepoint",
          "tags": [
            "SISAC",
            "Horarios",
            "Trenes"
          ]
        },
        {
          "id": "sisac-paso-estaciones",
          "title": "PASO ESTACIONES",
          "description": "Informe PowerBI con tiempos de paso y puntualidad de trenes por estaciones.",
          "url": "https://app.powerbi.com/groups/me/reports/e7746f87-fb6a-48d5-9d99-2b04e87a2af0/ReportSectionad879f1d54dfd238b537?ctid=f752ca51-e762-497a-939c-e7b7813268af",
          "icon": "barChart",
          "subgroup": "Power BI H24",
          "badgeType": "Power BI",
          "sourceType": "tool",
          "tags": [
            "PowerBI",
            "Estaciones",
            "SISAC"
          ]
        },
        {
          "id": "adif-segurcir",
          "logo": "assets/logos/adif-mark.png",
          "title": "SEGURIDAD EN LA CIRCULACIÓN",
          "description": "Portal oficial de Seguridad en la Circulación de ADIF (consignas, avisos y normativa).",
          "url": "http://segurcir.adif.es/sc/",
          "icon": "shieldCheck",
          "subgroup": "Seguridad y Circulación ADIF",
          "badgeType": "ADIF",
          "sourceType": "web",
          "tags": [
            "ADIF",
            "Seguridad",
            "Circulación"
          ]
        },
        {
          "id": "adif-circulacion",
          "logo": "assets/logos/adif-mark.png",
          "title": "CIRCULACIÓN (GLAV)",
          "description": "Acceso a la información de circulación de Líneas de Alta Velocidad (GLAV).",
          "url": "http://segurcir.adif.es/GLAV/GLAV.htm",
          "icon": "train",
          "subgroup": "Seguridad y Circulación ADIF",
          "badgeType": "ADIF",
          "code": "GLAV",
          "sourceType": "web",
          "tags": [
            "ADIF",
            "Circulación",
            "GLAV"
          ]
        },
        {
          "id": "adif-ultimo-tren",
          "logo": "assets/logos/adif-mark.png",
          "title": "ÚLTIMO TREN",
          "description": "Consulta operativa de última circulación para coordinación de inicio de banda de mantenimiento.",
          "url": "http://ager.circulacion.sso.adif.es/agw/SvAgwr12",
          "icon": "clock",
          "subgroup": "Seguridad y Circulación ADIF",
          "badgeType": "ADIF",
          "code": "BANDA",
          "sourceType": "tool",
          "tags": [
            "ADIF",
            "Último Tren",
            "Banda",
            "Circulación"
          ]
        },
        {
          "id": "rec-circulaciones-albali",
          "title": "CIRCULACIONES ALBALI",
          "description": "Visualización operativa de circulaciones ferroviarias en el tramo Albacete – Alicante.",
          "url": "https://visorlav.web.app/circulacionesalbali/",
          "icon": "train",
          "subgroup": "Seguimiento de Circulaciones",
          "badgeType": "App Web",
          "code": "ALBALI",
          "sourceType": "tool",
          "tags": [
            "Circulaciones",
            "ALBALI",
            "Trenes"
          ]
        }
      ]
    },
    {
      "id": "sistemas-normativa",
      "title": "Documental",
      "shortDesc": "SIOS, SGA ADIF, Precios y NRE",
      "description": "Plataformas SIOS de INECO, Sistema de Gestión y Base de Precios de ADIF, y buscador oficial de Normativa Técnica.",
      "icon": "database",
      "accent": "indigo",
      "items": [
        {
          "id": "sios-inventario",
          "logo": "assets/logos/sios.png",
          "title": "SIOS INVENTARIO",
          "description": "Acceso a la aplicación SIOS para consulta y gestión del inventario de activos ferroviarios.",
          "url": "https://siosinv.ineco.es/siosinv/login/auth",
          "icon": "database",
          "subgroup": "Suite SIOS (INECO)",
          "badgeType": "INECO",
          "code": "SIOS",
          "sourceType": "tool",
          "tags": [
            "SIOS",
            "Inventario",
            "INECO"
          ],
          "featured": true
        },
        {
          "id": "sios-documental",
          "logo": "assets/logos/sios.png",
          "title": "SIOS DOCUMENTAL",
          "description": "Gestor documental SIOS para repositorio técnico, informes y evidencias de mantenimiento.",
          "url": "https://siosgdoc.ineco.es/siosgdoc/login/auth",
          "icon": "archive",
          "subgroup": "Suite SIOS (INECO)",
          "badgeType": "INECO",
          "code": "SIOS",
          "sourceType": "tool",
          "tags": [
            "SIOS",
            "Documental",
            "INECO"
          ]
        },
        {
          "id": "sios-planificador",
          "logo": "assets/logos/sios.png",
          "title": "SIOS PLANIFICADOR",
          "description": "Herramienta de planificación de actividades e inspecciones en SIOS.",
          "url": "https://siosinv.ineco.es/planificadorsios/#/planificacion",
          "icon": "calendarCheck",
          "subgroup": "Suite SIOS (INECO)",
          "badgeType": "INECO",
          "code": "SIOS",
          "sourceType": "tool",
          "tags": [
            "SIOS",
            "Planificación",
            "Mantenimiento"
          ]
        },
        {
          "id": "gdoc-sga-adif",
          "title": "SISTEMA GESTION ADIF (SGA)",
          "description": "Buscador del Sistema de Gestión de ADIF para procedimientos, registros e instrucciones.",
          "url": "http://tomcat.pro.sso.adif.es/der9/views/busqueda/body-busqueda.jsp?nav=homeBusqueda",
          "icon": "fileSearch",
          "subgroup": "Gestión Documental",
          "badgeType": "ADIF",
          "code": "SGA",
          "sourceType": "tool",
          "tags": [
            "SGA",
            "ADIF",
            "Gestión Documental"
          ]
        },
        {
          "id": "gdoc-base-precios",
          "title": "BASE DE PRECIOS ADIF",
          "description": "Consulta oficial del cuadro y base de precios de unidades de obra y mantenimiento de ADIF.",
          "url": "https://bpa.adif.es/bp1/#/welcome",
          "icon": "euro",
          "subgroup": "Gestión Documental",
          "badgeType": "ADIF",
          "code": "BPA",
          "sourceType": "web",
          "tags": [
            "Precios",
            "ADIF",
            "Obra"
          ]
        },
        {
          "id": "norm-buscador",
          "title": "BUSCADOR (Normativa Técnica)",
          "description": "Buscador interno ADIF (NRE) de normas técnicas, NAP, NAV y especificaciones vigentes.",
          "url": "http://tomcat.pro.sso.adif.es/nre/views/documentacion/body-documentacion.jsp",
          "icon": "bookOpen",
          "subgroup": "Normativa Técnica",
          "badgeType": "ADIF",
          "code": "NRE",
          "sourceType": "tool",
          "tags": [
            "Normativa",
            "ADIF",
            "Técnica"
          ]
        },
        {
          "id": "norm-catalogo",
          "logo": "assets/logos/adif-mark.png",
          "title": "CATÁLOGO (Normativa Técnica)",
          "description": "Catálogo completo en PDF de la Normativa Técnica oficial publicada por ADIF.",
          "url": "https://www.adif.es/documents/20124/3371563/CatalogoNormativaTecnica.pdf",
          "icon": "fileText",
          "subgroup": "Normativa Técnica",
          "badgeType": "PDF",
          "code": "NRE",
          "sourceType": "doc",
          "tags": [
            "Normativa",
            "Catálogo",
            "ADIF",
            "PDF"
          ]
        }
      ]
    },
    {
      "id": "corporativo-accesos",
      "title": "Corporativo, Contraseñas y Oficina",
      "shortDesc": "INECO, ADIF, Okta, impresora e IA",
      "description": "Portales diarios de INECO y ADIF, gestión de contraseñas Okta/Microsoft, impresora/escáner de base y Copilot IA.",
      "icon": "building",
      "accent": "blue",
      "items": [
        {
          "id": "ineco-tickelia",
          "title": "TICKELIA",
          "description": "Liquidación de gastos de viaje, dietas y kilometraje en la intranet de INECO.",
          "url": "https://inet.ineco.es/prod/prod_menuIntranet20/Home/Index?ruta=/def02/LandingLiquidacionGastos/InicioLiquidacionesGastos.html",
          "icon": "receipt",
          "subgroup": "Vínculos INECO",
          "badgeType": "INECO",
          "code": "GASTOS",
          "sourceType": "tool",
          "tags": [
            "INECO",
            "Gastos",
            "Tickelia"
          ]
        },
        {
          "id": "ineco-intranet",
          "title": "INTRANET (INECO)",
          "description": "Portal corporativo principal de INECO para noticias, trámites y aplicaciones internas.",
          "url": "https://inet.ineco.es/prod/prod_menuIntranet20/",
          "icon": "building",
          "subgroup": "Vínculos INECO",
          "badgeType": "INECO",
          "sourceType": "web",
          "tags": [
            "INECO",
            "Intranet"
          ]
        },
        {
          "id": "ineco-control-horario",
          "title": "CONTROL HORARIO",
          "description": "Registro diario de jornada laboral, turnos, permisos y vacaciones en RRHH INECO.",
          "url": "https://inet.ineco.es/rrhh02/ControlHorario/Home/Horario",
          "icon": "clock",
          "subgroup": "Vínculos INECO",
          "badgeType": "INECO",
          "code": "RRHH",
          "sourceType": "tool",
          "tags": [
            "INECO",
            "Horario",
            "Vacaciones",
            "RRHH"
          ],
          "featured": true
        },
        {
          "id": "ineco-unidades-red",
          "title": "UNIDADES DE RED: M:\\ P:\\ Q:\\ G:\\",
          "description": "Acceso remoto web a las unidades compartidas corporativas de INECO.",
          "url": "https://storage.ineco.es/dana/home/index.cgi",
          "icon": "hardDrive",
          "subgroup": "Vínculos INECO",
          "badgeType": "Red Local",
          "code": "STORAGE",
          "sourceType": "tool",
          "tags": [
            "INECO",
            "Unidades",
            "Storage"
          ]
        },
        {
          "id": "ineco-correo",
          "title": "CORREO (Outlook 365)",
          "description": "Buzón de correo electrónico corporativo INECO en Microsoft 365 Web.",
          "url": "https://outlook.office365.com/mail/",
          "icon": "mail",
          "subgroup": "Vínculos INECO",
          "badgeType": "App Web",
          "code": "M365",
          "sourceType": "web",
          "tags": [
            "INECO",
            "Correo",
            "Outlook"
          ]
        },
        {
          "id": "ineco-onedrive",
          "title": "ONEDRIVE PERSONAL",
          "description": "Almacenamiento personal en la nube corporativa de INECO (Microsoft 365).",
          "url": "https://inecospain-my.sharepoint.com/",
          "icon": "cloud",
          "subgroup": "Vínculos INECO",
          "badgeType": "SharePoint",
          "code": "M365",
          "sourceType": "sharepoint",
          "tags": [
            "INECO",
            "OneDrive",
            "Nube"
          ]
        },
        {
          "id": "adif-inicia",
          "title": "INICIA (ADIF 365)",
          "description": "Acceso principal al ecosistema SharePoint / Office 365 corporativo de ADIF.",
          "url": "https://adif365.sharepoint.com/",
          "icon": "globe",
          "subgroup": "Vínculos ADIF",
          "badgeType": "SharePoint",
          "code": "ADIF",
          "sourceType": "sharepoint",
          "tags": [
            "ADIF",
            "Inicia",
            "SharePoint"
          ]
        },
        {
          "id": "adif-pidame",
          "title": "PIDAME",
          "description": "Sistema PIDAME de ADIF para consulta y seguimiento de incidencias y mantenimiento.",
          "url": "http://pidame.adif/",
          "icon": "wrench",
          "subgroup": "Vínculos ADIF",
          "badgeType": "ADIF",
          "code": "PIDAME",
          "sourceType": "tool",
          "tags": [
            "ADIF",
            "PIDAME",
            "Incidencias",
            "Mantenimiento"
          ]
        },
        {
          "id": "pwd-ineco",
          "title": "INECO (Cambiar Contraseña)",
          "description": "Portal de seguridad Microsoft para cambiar tu contraseña corporativa de INECO.",
          "url": "https://mysignins.microsoft.com/security-info/password/change",
          "icon": "key",
          "subgroup": "Contraseñas y Okta",
          "badgeType": "INECO",
          "code": "M365",
          "sourceType": "tool",
          "tags": [
            "Contraseña",
            "INECO",
            "Seguridad"
          ]
        },
        {
          "id": "pwd-adif-cambiar",
          "title": "CAMBIAR CONTRASEÑA (ADIF Okta)",
          "description": "Restablece o cambia tu contraseña de acceso a sistemas ADIF mediante Okta.",
          "url": "https://adif.okta.com/signin/forgot-password",
          "icon": "lock",
          "subgroup": "Contraseñas y Okta",
          "badgeType": "Okta",
          "code": "ADIF",
          "sourceType": "tool",
          "tags": [
            "Contraseña",
            "ADIF",
            "Okta"
          ]
        },
        {
          "id": "pwd-adif-desbloquear",
          "title": "DESBLOQUEAR CUENTA (ADIF Okta)",
          "description": "Autoservicio para desbloquear tu cuenta de usuario ADIF en Okta tras intentos fallidos.",
          "url": "https://adif.okta.com/signin/unlock",
          "icon": "unlock",
          "subgroup": "Contraseñas y Okta",
          "badgeType": "Okta",
          "code": "ADIF",
          "sourceType": "tool",
          "tags": [
            "Contraseña",
            "ADIF",
            "Okta",
            "Desbloqueo"
          ]
        },
        {
          "id": "ofi-impresora",
          "title": "IMPRESORA (Base Monforte)",
          "description": "Panel web directo de la impresora multifunción de la oficina (red local 10.112.175.19).",
          "url": "http://10.112.175.19/wcd/print.xml",
          "icon": "printer",
          "subgroup": "Oficina Base e IA",
          "badgeType": "Red Local",
          "code": "LAN",
          "sourceType": "tool",
          "tags": [
            "Impresora",
            "Oficina",
            "Base"
          ]
        },
        {
          "id": "ofi-escaner",
          "title": "ESCANER (Base Monforte)",
          "description": "Acceso al buzón de documentos escaneados en la multifunción de la base (10.112.175.19).",
          "url": "http://10.112.175.19/wcd/box_login.xml",
          "icon": "scan",
          "subgroup": "Oficina Base e IA",
          "badgeType": "Red Local",
          "code": "LAN",
          "sourceType": "tool",
          "tags": [
            "Escáner",
            "Oficina",
            "Base"
          ]
        },
        {
          "id": "ofi-copilot",
          "title": "Copilot INECO",
          "description": "Asistente de Inteligencia Artificial corporativo de Microsoft protegido para entorno de trabajo.",
          "url": "https://copilot.microsoft.com/",
          "icon": "sparkles",
          "subgroup": "Oficina Base e IA",
          "badgeType": "App Web",
          "code": "IA",
          "sourceType": "tool",
          "tags": [
            "IA",
            "Copilot",
            "INECO",
            "Productividad"
          ]
        }
      ]
    },
    {
      "id": "lav-este-gestiones",
      "title": "LAV ESTE",
      "shortDesc": "Organigrama, flota y personas",
      "description": "Organigrama y ámbitos de LAV Este, directorios de personal, control de vehículos, ocupación, vacaciones y utilidades de campo.",
      "icon": "network",
      "accent": "green",
      "items": [
        {
          "id": "lav-mapa",
          "title": "MAPA (LAV Este)",
          "description": "Mapa interactivo de instalaciones, bases y telecomunicaciones de LAV Este.",
          "url": "https://ivandlpn.github.io/TelecoLavEste/Organigrama/mapa.html",
          "icon": "map",
          "subgroup": "LAV Este",
          "badgeType": "App Web",
          "sourceType": "tool",
          "tags": [
            "LAV Este",
            "Mapa",
            "Teleco"
          ]
        },
        {
          "id": "lav-organigrama",
          "title": "ORGANIGRAMA (LAV Este)",
          "description": "Estructura organizativa interactiva de equipos y responsabilidades en LAV Este.",
          "url": "https://ivandlpn.github.io/TelecoLavEste/Organigrama/",
          "icon": "network",
          "subgroup": "LAV Este",
          "badgeType": "App Web",
          "sourceType": "tool",
          "tags": [
            "LAV Este",
            "Organigrama",
            "Equipo"
          ]
        },
        {
          "id": "lav-directorio",
          "title": "DIRECTORIO (LAV Este)",
          "description": "Buscador rápido de contactos técnicos y responsables de LAV Este.",
          "url": "https://ivandlpn.github.io/TelecoLavEste/Organigrama/directorio.html",
          "icon": "phoneCall",
          "subgroup": "LAV Este",
          "badgeType": "App Web",
          "sourceType": "tool",
          "tags": [
            "LAV Este",
            "Directorio",
            "Contactos"
          ]
        },
        {
          "id": "lav-contactos-bases",
          "title": "CONTACTOS BASES Y JEFATURAS",
          "description": "Excel oficial ADIF con teléfonos de todas las bases de mantenimiento y jefaturas AV.",
          "url": "https://adif365.sharepoint.com/:x:/r/sites/SubdirecciondeOperacionesAV/Documentos%20compartidos/0.%20Subdirecci%c3%b3n%20de%20Operaciones%20AV/Subdirecci%c3%b3n/ADMINISTRATIVOS/PREGUNTAME%202.1/TEL%c3%89FONOS/TEL%c3%89FONOS%20BASES%20Y%20JEFATURAS%202023.xlsx?d=w8ea1214a13c44835bcb646a6c7ba6921&csf=1&web=1&e=aiH9h4",
          "icon": "fileSpreadsheet",
          "subgroup": "LAV Este",
          "badgeType": "Excel",
          "code": "ADIF",
          "sourceType": "sharepoint",
          "tags": [
            "Teléfonos",
            "Bases",
            "Jefaturas",
            "ADIF"
          ]
        },
        {
          "id": "lav-ambitos-bases",
          "title": "ÁMBITOS BASES",
          "description": "Plano PDF de delimitación geográfica y PKs de las Bases de Mantenimiento de LAV Este.",
          "url": "https://inecospain.sharepoint.com/sites/MONMUR/SiteAssets/SitePages/Home/Ambitos-Bases-LAV-ESTE.pdf?web=1",
          "icon": "layers",
          "subgroup": "LAV Este",
          "badgeType": "PDF",
          "code": "BASES",
          "sourceType": "doc",
          "tags": [
            "Ámbitos",
            "Bases",
            "LAV Este"
          ]
        },
        {
          "id": "lav-ambitos-cps",
          "title": "ÁMBITOS CPS",
          "description": "Documento PDF con los ámbitos de Centros de Protección y Seguridad de LAV Este.",
          "url": "https://inecospain.sharepoint.com/sites/MONMUR/SiteAssets/SitePages/Home/%C3%81mbito-CPS-LAV-ESTE.pdf?web=1",
          "icon": "layers",
          "subgroup": "LAV Este",
          "badgeType": "PDF",
          "code": "CPS",
          "sourceType": "doc",
          "tags": [
            "Ámbitos",
            "CPS",
            "LAV Este"
          ]
        },
        {
          "id": "per-directorio-adif",
          "title": "DIRECTORIO ADIF",
          "description": "Buscador corporativo de personal, extensiones y departamentos en Portal Inicia ADIF.",
          "url": "http://inicia.adif.es/wps/portal/PortalInicia/Inicio.Recursos/Directorio/%21ut/p/c5/04_SB8K8xLLM9MSSzPy8xBz9CP0os3g_Zz8LRydDRwN_P0dzA89go1ATi7AgIwN3c6B8JJK8u5uHG1De3zswxNPM2N3VhBjdBjiAowEB3eEg15rFB3p4QFQYeIcaGXj6-Tg6mwZ7G5hYGEHk8bkOJI_Hfj-P_NxU_YLc0AiDzIB0ANSHxFo%21/dl3/d3/L2dBISEvZ0FBIS9nQSEh/",
          "icon": "users",
          "subgroup": "Personas",
          "badgeType": "ADIF",
          "sourceType": "web",
          "tags": [
            "Directorio",
            "Personas",
            "ADIF"
          ]
        },
        {
          "id": "per-personae-ineco",
          "title": "PERSONAE INECO",
          "description": "Buscador interno de compañeros, teléfonos, correos y unidades organizativas de INECO.",
          "url": "https://inet.ineco.es/rrhh02/Personae/Buscador.aspx",
          "icon": "userCheck",
          "subgroup": "Personas",
          "badgeType": "INECO",
          "sourceType": "tool",
          "tags": [
            "Personae",
            "Personas",
            "INECO",
            "Directorio"
          ]
        },
        {
          "id": "ges-ficha-incidencia",
          "title": "FICHA INCIDENCIA (PIDAME)",
          "description": "Acceso directo al selector de fichas de incidencias dentro de PIDAME ADIF.",
          "url": "http://pidame.adif/selectorInfFichaIncidencias.php?&idx=0&mnu_accso=173",
          "icon": "alertTriangle",
          "subgroup": "Gestiones de Base",
          "badgeType": "ADIF",
          "code": "PIDAME",
          "sourceType": "tool",
          "tags": [
            "Incidencia",
            "PIDAME",
            "ADIF"
          ]
        },
        {
          "id": "ges-mdc-proyecto",
          "title": "MDC (Proyecto 222666)",
          "description": "Carpeta compartida del Proyecto 222666 (MDC) con documentación contractual y de gestión.",
          "url": "https://inecospain.sharepoint.com/sites/Proyecto222666/Documentos%20compartidos/MDC",
          "icon": "folderOpen",
          "subgroup": "Gestiones de Base",
          "badgeType": "SharePoint",
          "code": "222666",
          "sourceType": "sharepoint",
          "tags": [
            "MDC",
            "Proyecto",
            "SharePoint"
          ]
        },
        {
          "id": "ges-contactos-problemas",
          "title": "CONTACTOS PROBLEMAS",
          "description": "Listado Excel de contactos clave para escalado y resolución rápida de problemas.",
          "url": "https://inecospain.sharepoint.com/sites/MONMUR/SiteAssets/SitePages/MONMUR/CONTACTOS-PARA-RESOLUCION-DE-PROBLEMAS.xlsx?web=1",
          "icon": "phoneCall",
          "subgroup": "Gestiones de Base",
          "badgeType": "Excel",
          "code": "SOPORTE",
          "sourceType": "sharepoint",
          "tags": [
            "Contactos",
            "Problemas",
            "Soporte"
          ]
        },
        {
          "id": "ges-vacaciones",
          "title": "VACACIONES y Calendario Laboral",
          "description": "Carpeta 03 Calendario Laboral de la base para consultar festivos, turnos y planificación de vacaciones.",
          "url": "https://inecospain.sharepoint.com/sites/MONMUR/Documentos%20compartidos/03%20Calendario%20Laboral",
          "icon": "umbrella",
          "subgroup": "Gestiones de Base",
          "badgeType": "SharePoint",
          "code": "03 CAL",
          "sourceType": "sharepoint",
          "tags": [
            "Vacaciones",
            "Calendario",
            "Turnos",
            "Base"
          ]
        },
        {
          "id": "otr-soav",
          "title": "SOAV (Subd. Operaciones AV)",
          "description": "Espacio SharePoint de la Subdirección de Operaciones de Alta Velocidad de ADIF.",
          "url": "https://adif365.sharepoint.com/sites/SubdirecciondeOperacionesAV/",
          "icon": "globe",
          "subgroup": "Otros Vínculos",
          "badgeType": "SharePoint",
          "code": "SOAV",
          "sourceType": "sharepoint",
          "tags": [
            "SOAV",
            "ADIF",
            "Alta Velocidad"
          ]
        },
        {
          "id": "otr-teleco-lav-este",
          "title": "TELECO LAV ESTE",
          "description": "Página dedicada de telecomunicaciones LAV Este de la Base MDC.",
          "url": "https://inecospain.sharepoint.com/sites/MONMUR/SitePages/TELECO%20LAV%20ESTE.aspx",
          "icon": "radio",
          "subgroup": "Otros Vínculos",
          "badgeType": "SharePoint",
          "code": "TELECO",
          "sourceType": "sharepoint",
          "tags": [
            "Teleco",
            "LAV Este",
            "SharePoint"
          ]
        }
      ]
    },
    {
      "id": "mapas-ejes",
      "title": "Mapas",
      "shortDesc": "RFIG, capas ADIF y OpenRailwayMap",
      "description": "Cartografía oficial RFIG y ADIF y OpenRailwayMap mundial.",
      "icon": "map",
      "accent": "amber",
      "items": [
        {
          "id": "map-rfig-detalle",
          "title": "MAPA DETALLE (RFIG)",
          "description": "Plano de detalle PDF de la Red Ferroviaria de Interés General (edición 2023-11).",
          "url": "https://inecospain.sharepoint.com/sites/MONMUR/Documentos%20compartidos/02%20Mapas/RFIG%202023-11.pdf?web=1",
          "icon": "map",
          "subgroup": "Mapas Ferroviarios",
          "badgeType": "PDF",
          "code": "RFIG",
          "sourceType": "doc",
          "tags": [
            "Mapa",
            "RFIG",
            "PDF"
          ]
        },
        {
          "id": "map-capas-adif",
          "title": "MAPA CAPAS (ADIF)",
          "description": "Visor interactivo oficial de ADIF con capas de infraestructura, estaciones y líneas.",
          "url": "https://www.adif.es/static-data/mapa/index.html",
          "icon": "layers",
          "subgroup": "Mapas Ferroviarios",
          "badgeType": "ADIF",
          "code": "CAPAS",
          "sourceType": "tool",
          "tags": [
            "Mapa",
            "ADIF",
            "Capas"
          ]
        },
        {
          "id": "map-openrailwaymap",
          "title": "OpenRailwayMap (MUNDIAL)",
          "description": "Mapa ferroviario abierto mundial con detalle de vías, velocidades máximas y señalización.",
          "url": "https://www.openrailwaymap.org/",
          "icon": "globe",
          "subgroup": "Mapas Ferroviarios",
          "badgeType": "App Web",
          "code": "ORM",
          "sourceType": "web",
          "tags": [
            "Mapa",
            "OpenRailwayMap",
            "Vías"
          ]
        },
        {
          "id": "sisac-mapa-rfig",
          "title": "MAPA RFIG (SISAC)",
          "description": "Sección de mapas de la Red Ferroviaria de Interés General dentro del portal SISAC.",
          "url": "https://adif365.sharepoint.com/sites/cisac/SitePages/Mapas.aspx",
          "icon": "map",
          "subgroup": "Mapas Ferroviarios",
          "badgeType": "SharePoint",
          "code": "RFIG",
          "sourceType": "sharepoint",
          "tags": [
            "SISAC",
            "Mapa",
            "RFIG"
          ]
        }
      ]
    },
    {
      "id": "formacion",
      "title": "Formación",
      "shortDesc": "PHAROS, Structuralia y Campus ADIF",
      "description": "Plataformas de aprendizaje INECO PHAROS, Charlas a mediodía, Masterclasses Structuralia sobre LAV y Campus ADIF-FFE.",
      "icon": "graduationCap",
      "accent": "purple",
      "items": [
        {
          "id": "for-pharos",
          "title": "PHAROS (INECO)",
          "description": "Plataforma de formación corporativa INECO para cursos y conocimientos técnicos.",
          "url": "https://ineco2.aulapharos.com/my/",
          "icon": "graduationCap",
          "subgroup": "INECO Formación",
          "badgeType": "INECO",
          "code": "AULA",
          "sourceType": "web",
          "tags": [
            "Formación",
            "PHAROS",
            "INECO"
          ]
        },
        {
          "id": "for-charlas-mediodia",
          "title": "Charlas a mediodía",
          "description": "Webinars y sesiones divulgativas sobre temas técnicos de actualidad en INECO.",
          "url": "https://inecospain.sharepoint.com/sites/DCMATI/CHARLAS/SitePages/Charlas-a-mediod%C3%ADa.aspx",
          "icon": "playCircle",
          "subgroup": "INECO Formación",
          "badgeType": "SharePoint",
          "code": "WEBINAR",
          "sourceType": "sharepoint",
          "tags": [
            "Formación",
            "Webinar",
            "INECO"
          ]
        },
        {
          "id": "for-str-inspeccion",
          "title": "Inspección de Infraestructuras ferroviarias",
          "description": "Masterclass Structuralia sobre metodologías y criterios de inspección en infraestructuras ferroviarias.",
          "url": "https://youtu.be/IOkkBR5pxYY?si=rBNW_O2GIR9omL1B&t=518",
          "icon": "youtube",
          "isYoutube": true,
          "subgroup": "Structuralia",
          "badgeType": "YouTube",
          "code": "VIDEO",
          "sourceType": "web",
          "tags": [
            "Formación",
            "Structuralia",
            "Inspección",
            "Vídeo"
          ]
        },
        {
          "id": "for-str-costes-const",
          "title": "Costes Construcción de una LAV",
          "description": "Masterclass Structuralia sobre estructura de costes en la construcción de Líneas de Alta Velocidad.",
          "url": "https://www.youtube.com/watch?v=wny9jchrmCI&t=560s",
          "icon": "youtube",
          "isYoutube": true,
          "subgroup": "Structuralia",
          "badgeType": "YouTube",
          "code": "VIDEO",
          "sourceType": "web",
          "tags": [
            "Formación",
            "Structuralia",
            "LAV",
            "Costes"
          ]
        },
        {
          "id": "for-str-costes-mant",
          "title": "Costes de Mantenimiento de una LAV",
          "description": "Masterclass Structuralia sobre planificación y costes del mantenimiento de una LAV.",
          "url": "https://www.youtube.com/watch?v=Hlb50hDSjIc&t=555s",
          "icon": "youtube",
          "isYoutube": true,
          "subgroup": "Structuralia",
          "badgeType": "YouTube",
          "code": "VIDEO",
          "sourceType": "web",
          "tags": [
            "Formación",
            "Structuralia",
            "LAV",
            "Mantenimiento"
          ]
        },
        {
          "id": "for-cfv-adif",
          "title": "CFV - Campus ADIF-FFE",
          "description": "Centro de Formación Virtual de ADIF y la Fundación de los Ferrocarriles Españoles.",
          "url": "http://cfv.adif.es/campusffe/",
          "icon": "bookOpen",
          "subgroup": "ADIF Formación",
          "badgeType": "ADIF",
          "code": "CFV",
          "sourceType": "web",
          "tags": [
            "Formación",
            "ADIF",
            "FFE",
            "Campus"
          ]
        }
      ]
    },
    {
      "id": "miscelanea",
      "title": "Miscelánea",
      "shortDesc": "Visor MDC, ALBALI 3D y Trivial",
      "description": "Visores propios del laboratorio y herramientas didácticas de la Base.",
      "icon": "sparkles",
      "accent": "purple",
      "items": [
        {
          "id": "rec-visor-mdc",
          "title": "VISOR MDC",
          "description": "Mapa interactivo específico del ámbito de Monforte del Cid para localizar activos e infraestructura.",
          "url": "https://ivandlpn.github.io/laboratorio/visormdc/mdc/mapa",
          "icon": "radar",
          "subgroup": "Visores",
          "badgeType": "App Web",
          "code": "MDC",
          "sourceType": "tool",
          "tags": [
            "Visor",
            "Mapa",
            "MDC",
            "Infraestructura"
          ],
          "featured": true
        },
        {
          "id": "rec-albali-3d",
          "title": "ALBALI 3D",
          "description": "Recorrido virtual tridimensional del eje Albacete – Alicante para inspección visual del trazado.",
          "url": "https://ivandlpn.github.io/laboratorio/visor3d/?eje=este",
          "icon": "box3d",
          "subgroup": "Visores",
          "badgeType": "App Web",
          "code": "3D",
          "sourceType": "tool",
          "tags": [
            "3D",
            "ALBALI",
            "Visor",
            "Trazado"
          ]
        },
        {
          "id": "rec-trivial-ferroviario",
          "title": "TRIVIAL FERROVIARIO",
          "description": "Juego interactivo didáctico para repasar conocimientos técnicos ferroviarios y del ámbito.",
          "url": "https://trivial-ferroviario-614517402955.us-west1.run.app/",
          "icon": "trophy",
          "subgroup": "Didáctica",
          "badgeType": "App Web",
          "sourceType": "web",
          "tags": [
            "Formación",
            "Trivial",
            "Ferroviario"
          ]
        }
      ]
    },
    {
      "id": "recursos",
      "title": "Recursos",
      "shortDesc": "Utilidades y tráfico",
      "description": "Utilidades de apoyo para el día a día: localizar el móvil y consultar el tráfico (DGT).",
      "icon": "wrench",
      "accent": "green",
      "items": [
        {
          "id": "otr-encuentra-movil",
          "title": "ENCUENTRA TU MÓVIL",
          "description": "Servicio de Google para localizar, hacer sonar o bloquear tu teléfono en caso de pérdida.",
          "url": "https://myaccount.google.com/intro/find-your-phone?hl=es-ES",
          "icon": "smartphone",
          "subgroup": "Utilidades",
          "badgeType": "App Web",
          "sourceType": "web",
          "tags": [
            "Móvil",
            "Utilidades"
          ]
        },
        {
          "id": "otr-dgt-trafico",
          "title": "DGT - Información de tráfico",
          "description": "Mapa en tiempo real de incidencias, obras y tráfico en carreteras para desplazamientos en vehículo.",
          "url": "https://infocar.dgt.es/etraffic/",
          "icon": "car",
          "subgroup": "Utilidades",
          "badgeType": "App Web",
          "code": "DGT",
          "sourceType": "web",
          "tags": [
            "DGT",
            "Tráfico",
            "Carretera",
            "Vehículos"
          ]
        }
      ]
    }
  ],
  "weather": [
    {
      "id": "w-alicante",
      "city": "Alicante",
      "lat": 38.3452,
      "lon": -0.481,
      "msnUrl": "https://a.msn.com/54/es-es/ct38.34521103,-0.48099449?weadegreetype=C",
      "aemetUrl": "https://www.aemet.es/es/eltiempo/prediccion/municipios/alacant-alicante-id03014"
    },
    {
      "id": "w-monforte",
      "city": "Monforte del Cid",
      "lat": 38.3792,
      "lon": -0.7292,
      "msnUrl": "https://a.msn.com/54/es-es/ct38.37923049926758,-0.7292370200157166?weadegreetype=C",
      "aemetUrl": "http://www.aemet.es/es/eltiempo/prediccion/municipios/monforte-del-cid-id03088"
    },
    {
      "id": "w-villena",
      "city": "Villena",
      "lat": 38.6363,
      "lon": -0.866,
      "msnUrl": "https://a.msn.com/54/es-es/ct38.636348724365234,-0.8660129904747009?weadegreetype=C",
      "aemetUrl": "http://www.aemet.es/es/eltiempo/prediccion/municipios/villena-id03140"
    },
    {
      "id": "w-bonete",
      "city": "Bonete",
      "lat": 38.8693,
      "lon": -1.3485,
      "msnUrl": "https://a.msn.com/54/es-es/ct38.869300842285156,-1.3485169410705566?weadegreetype=C",
      "aemetUrl": "http://www.aemet.es/es/eltiempo/prediccion/municipios/bonete-id02018"
    }
  ],
  "repository": {
    "baseFolderUrl": "https://inecospain.sharepoint.com/sites/MONMUR/Documentos%20compartidos/",
    "shortcuts": [
      {
        "title": "Documentos compartidos · Base MDC",
        "subtitle": "Biblioteca principal de documentación de la Base de Monforte del Cid",
        "url": "https://inecospain.sharepoint.com/sites/MONMUR/Documentos%20compartidos/Forms/AllItems.aspx",
        "icon": "folder"
      },
      {
        "title": "MDC · Proyecto 222666",
        "subtitle": "Documentación de gestión y contrato de la base",
        "url": "https://inecospain.sharepoint.com/sites/Proyecto222666/Documentos%20compartidos/MDC",
        "icon": "briefcase"
      }
    ],
    "folders": [
      "01 Organigrama",
      "02 Mapas",
      "03 Calendario Laboral",
      "04 Mallas",
      "05 Formación",
      "06 Horario Trenes",
      "07 Puertas",
      "08 Procedimientos",
      "09 Teleco",
      "10 VPN OKTA IVANTI CISCO",
      "11 Instrucciones Técnicas",
      "12 Tiras",
      "13 Ámbitos",
      "14 PIDAME",
      "15 Circulaciones",
      "16 - OBRA 5G",
      "Aplicaciones",
      "Asistente LAV ESTE",
      "General",
      "MiPK",
      "Videos"
    ],
    "rootFiles": [
      "Agente de 08 Procedimientos.agent",
      "Agente de Documentos compartidos.agent",
      "Asistente LAV ESTE.lnk"
    ]
  },
  "team": {
    "description": "Conoce al equipo que forma la Base Monforte: profesionales de INECO y ADIF que colaboran para garantizar el funcionamiento y la excelencia operativa.",
    "members": [
      {
        "name": "Botella Díez, Ernesto",
        "role": "Jefe de Unidad",
        "org": "INECO"
      },
      {
        "name": "Rodríguez de la Fuente, Juan Pablo",
        "role": "Jefe de Base",
        "org": "ADIF"
      },
      {
        "name": "Sánchez Hernández, Alberto",
        "role": "Cuadro Técnico",
        "org": "ADIF"
      },
      {
        "name": "Terol Ramos, Pascual",
        "role": "Técnico de IISS",
        "org": "INECO"
      },
      {
        "name": "de la Paz Notario, Iván",
        "role": "Técnico de Comunicaciones",
        "org": "INECO"
      },
      {
        "name": "Cuerda Berbel, Irene",
        "role": "Técnica Documental",
        "org": "INECO"
      },
      {
        "name": "Martín Mendoza, José Luis",
        "role": "Técnico de Explanaciones",
        "org": "INECO"
      },
      {
        "name": "Jover Escolano, María Gloria",
        "role": "Técnica de Inversiones",
        "org": "INECO"
      },
      {
        "name": "Cremades Henche, Eduardo",
        "role": "Técnico de Infra y Vía",
        "org": "INECO"
      },
      {
        "name": "Córdoba Vega, José Antonio",
        "role": "Técnico de Infra y Vía",
        "org": "INECO"
      },
      {
        "name": "Codes Alarcón, Ana María",
        "role": "Técnica de Infra y Vía",
        "org": "INECO"
      },
      {
        "name": "Ureña Muñoz, Manuel",
        "role": "Técnico de Infra y Vía",
        "org": "INECO"
      },
      {
        "name": "Delgado Sánchez, Raúl",
        "role": "Técnico de Infra y Vía",
        "org": "INECO"
      },
      {
        "name": "Álvarez Pérez, Iván",
        "role": "Técnico de Infra y Vía",
        "org": "INECO"
      }
    ]
  },
  "location": {
    "name": "Base de Mantenimiento de Monforte del Cid",
    "address": "Ctra. Cv. 825, Km. 9,5, 03670, Monforte del Cid (Alicante)",
    "lat": 38.406901,
    "lon": -0.694156,
    "zoom": 17,
    "googleMapsUrl": "https://www.google.com/maps/search/?api=1&query=38.406901,-0.694156",
    "directionsUrl": "https://www.google.com/maps/dir/?api=1&destination=38.406901,-0.694156",
    "specs": {
      "pk": "PK 442+800 (aprox. LAV Madrid–Alicante)",
      "carretera": "CV-825, Km. 9,5",
      "cp": "03670",
      "municipio": "Monforte del Cid (Alicante)",
      "coordenadas": "38.4069° N, 0.6942° W"
    },
    "travelMatrix": [
      {
        "id": "tm-alicante",
        "destination": "Alicante Terminal",
        "distance": "~25 km",
        "duration": "22 min",
        "route": "A-31 / CV-825",
        "category": "Estación AV"
      },
      {
        "id": "tm-villena",
        "destination": "Villena AV",
        "distance": "~32 km",
        "duration": "26 min",
        "route": "A-31",
        "category": "Estación AV"
      },
      {
        "id": "tm-aeropuerto",
        "destination": "Aeropuerto Alicante-Elche",
        "distance": "~24 km",
        "duration": "20 min",
        "route": "A-70 / N-338",
        "category": "Aeropuerto"
      },
      {
        "id": "tm-murcia",
        "destination": "Murcia",
        "distance": "~65 km",
        "duration": "48 min",
        "route": "A-7 / A-30",
        "category": "Estación AV"
      }
    ],
    "aerialGallery": [
      {
        "id": "ag-playa-vias",
        "title": "Playa de Vías Norte",
        "subtitle": "Haces de estacionamiento de maquinaria de vía y desvíos de acceso a LAV.",
        "tag": "Vía e Infraestructura",
        "accent": "cyan",
        "coords": "38.4075° N, 0.6948° W",
        "url": "https://inecospain.sharepoint.com/sites/MONMUR/Documentos%20compartidos/Videos"
      },
      {
        "id": "ag-nave-gruas",
        "title": "Nave Principal y Grúas Pórtico",
        "subtitle": "Talleres de mantenimiento, oficinas técnicas MDC y zona de acopio bajo pórtico.",
        "tag": "Instalaciones Base",
        "accent": "blue",
        "coords": "38.4069° N, 0.6942° W",
        "url": "https://inecospain.sharepoint.com/sites/MONMUR/Documentos%20compartidos/Videos"
      },
      {
        "id": "ag-acceso-cv825",
        "title": "Acceso CV-825",
        "subtitle": "Entrada principal de vehículos y flota desde carretera CV-825, Km. 9,5.",
        "tag": "Acceso Rodado",
        "accent": "indigo",
        "coords": "38.4059° N, 0.6934° W",
        "url": "https://www.google.com/maps/dir/?api=1&destination=38.406901,-0.694156"
      },
      {
        "id": "ag-entorno-lav",
        "title": "Entorno LAV Este",
        "subtitle": "Conexión estratégica con el corredor Albacete – Alicante y ramal hacia Murcia.",
        "tag": "Corredor LAV Este",
        "accent": "amber",
        "coords": "38.4082° N, 0.6915° W",
        "url": "https://ivandlpn.github.io/laboratorio/visormdc/mdc/mapa"
      }
    ]
  },
  "featuredVideo": {
    "title": "Base Monforte.mp4",
    "duration": "2:59",
    "description": "Vista aérea de la Base de Mantenimiento de Monforte del Cid: playa de vías, instalaciones y grúas pórtico.",
    "url": "https://inecospain.sharepoint.com/sites/MONMUR/Documentos%20compartidos/Videos",
    "ctaLabel": "Abrir carpeta Videos"
  },
  "events": [
    {
      "id": "ev-nochebuena-2026",
      "date": "2026-12-24",
      "title": "🎄 Nochebuena",
      "allDay": true,
      "type": "nacional",
      "scope": "Nacional"
    },
    {
      "id": "ev-navidad-2026",
      "date": "2026-12-25",
      "title": "🎄 Navidad",
      "allDay": true,
      "type": "nacional",
      "scope": "Nacional"
    },
    {
      "id": "ev-nochevieja-2026",
      "date": "2026-12-31",
      "title": "🍇 Nochevieja",
      "allDay": true,
      "type": "nacional",
      "scope": "Nacional"
    },
    {
      "id": "ev-ano-nuevo-2027",
      "date": "2027-01-01",
      "title": "🥂 Año Nuevo",
      "allDay": true,
      "type": "nacional",
      "scope": "Nacional"
    },
    {
      "id": "ev-reyes-2027",
      "date": "2027-01-06",
      "title": "👑 Epifanía del Señor (Reyes)",
      "allDay": true,
      "type": "nacional",
      "scope": "Nacional"
    },
    {
      "id": "ev-san-jose",
      "date": "2027-03-19",
      "title": "🔥 San José",
      "allDay": true,
      "type": "autonomico",
      "scope": "Comunitat Valenciana"
    },
    {
      "id": "ev-viernes-santo-2027",
      "date": "2027-03-26",
      "title": "✝️ Viernes Santo",
      "allDay": true,
      "type": "nacional",
      "scope": "Nacional"
    },
    {
      "id": "ev-lunes-pascua-2027",
      "date": "2027-03-29",
      "title": "🐣 Lunes de Pascua",
      "allDay": true,
      "type": "autonomico",
      "scope": "Comunitat Valenciana"
    },
    {
      "id": "ev-santa-faz-2027",
      "date": "2027-04-08",
      "title": "⛪ Santa Faz (Alicante)",
      "allDay": true,
      "type": "local",
      "scope": "Alicante"
    },
    {
      "id": "ev-dia-trabajo-2027",
      "date": "2027-05-01",
      "title": "🛠️ Fiesta del Trabajo",
      "allDay": true,
      "type": "nacional",
      "scope": "Nacional"
    },
    {
      "id": "ev-hogueras-alicante-2027",
      "date": "2027-06-23",
      "title": "🔥 Hogueras de San Juan (Alicante)",
      "allDay": true,
      "type": "local",
      "scope": "Alicante"
    },
    {
      "id": "ev-san-juan-2027",
      "date": "2027-06-24",
      "title": "🔥 San Juan",
      "allDay": true,
      "type": "autonomico",
      "scope": "Comunitat Valenciana"
    },
    {
      "id": "ev-asuncion-2027",
      "date": "2027-08-15",
      "title": "⭐ Asunción de la Virgen",
      "allDay": true,
      "type": "nacional",
      "scope": "Nacional"
    },
    {
      "id": "ev-virgen-orito-2027",
      "date": "2027-09-08",
      "title": "🏛️ Virgen de Orito (Monforte del Cid)",
      "allDay": true,
      "type": "local",
      "scope": "Monforte del Cid"
    },
    {
      "id": "ev-comunidad-valenciana",
      "date": "2027-10-09",
      "title": "🟡🔴 Día de la Comunitat Valenciana",
      "allDay": true,
      "type": "autonomico",
      "scope": "Comunitat Valenciana"
    },
    {
      "id": "ev-fiesta-nacional-2027",
      "date": "2027-10-12",
      "title": "🇪🇸 Fiesta Nacional de España",
      "allDay": true,
      "type": "nacional",
      "scope": "Nacional"
    },
    {
      "id": "ev-todos-los-santos",
      "date": "2027-11-01",
      "title": "🕯️ Todos los Santos",
      "allDay": true,
      "type": "nacional",
      "scope": "Nacional"
    },
    {
      "id": "ev-constitucion",
      "date": "2027-12-06",
      "title": "📖 Día de la Constitución",
      "allDay": true,
      "type": "nacional",
      "scope": "Nacional"
    },
    {
      "id": "ev-inmaculada-2027",
      "date": "2027-12-08",
      "title": "✨ Inmaculada Concepción",
      "allDay": true,
      "type": "nacional",
      "scope": "Nacional"
    },
    {
      "id": "ev-purisima-monforte-2027",
      "date": "2027-12-09",
      "title": "🎺 Moros y Cristianos · Purísima (Monforte del Cid)",
      "allDay": true,
      "type": "local",
      "scope": "Monforte del Cid"
    },
    {
      "id": "ev-navidad-2027",
      "date": "2027-12-25",
      "title": "🎄 Navidad",
      "allDay": true,
      "type": "nacional",
      "scope": "Nacional"
    }
  ],
  "santoral": {
    "01-01": "Santa María, Madre de Dios",
    "01-02": "San Basilio Magno y San Gregorio Nacianceno",
    "01-03": "Santa Genoveva",
    "01-05": "Santa Emiliana",
    "01-06": "Epifanía del Señor (Reyes Magos)",
    "01-07": "San Raimundo de Peñafort",
    "01-13": "San Hilario",
    "01-17": "San Antonio Abad (San Antón)",
    "01-20": "San Sebastián y San Fabián",
    "01-21": "Santa Inés",
    "01-22": "San Vicente Mártir",
    "01-24": "San Francisco de Sales",
    "01-26": "San Timoteo y San Tito",
    "01-28": "Santo Tomás de Aquino",
    "01-31": "San Juan Bosco",
    "02-02": "Presentación del Señor (La Candelaria)",
    "02-03": "San Blas",
    "02-05": "Santa Águeda",
    "02-11": "Nuestra Señora de Lourdes",
    "02-14": "San Valentín · Santos Cirilo y Metodio",
    "02-18": "Santa Bernardita",
    "02-22": "Cátedra de San Pedro",
    "03-01": "San Rosendo",
    "03-03": "San Emeterio y San Celedonio",
    "03-07": "Santas Perpetua y Felicidad",
    "03-08": "San Juan de Dios",
    "03-09": "Santa Francisca Romana",
    "03-17": "San Patricio",
    "03-19": "San José",
    "03-20": "Santa Claudia y San Martín Dumiense",
    "03-25": "Anunciación del Señor",
    "03-26": "San Braulio",
    "03-29": "San Segundo",
    "04-01": "San Hugo y San Venancio",
    "04-02": "San Francisco de Paula",
    "04-05": "San Vicente Ferrer",
    "04-08": "San Dionisio · Santa Faz (Alicante)",
    "04-11": "San Estanislao",
    "04-16": "Santa Engracia",
    "04-21": "San Anselmo",
    "04-23": "San Jorge",
    "04-25": "San Marcos Evangelista",
    "04-26": "San Isidoro y San Cleto",
    "04-27": "Nuestra Señora de Montserrat",
    "04-28": "San Pedro Chanel y San Luis María",
    "04-29": "Santa Catalina de Siena",
    "05-01": "San José Obrero",
    "05-02": "San Atanasio",
    "05-03": "Santos Felipe y Santiago",
    "05-10": "San Juan de Ávila",
    "05-13": "Nuestra Señora de Fátima",
    "05-15": "San Isidro Labrador",
    "05-17": "San Pascual Bailón",
    "05-22": "Santa Rita de Casia",
    "05-25": "San Beda y San Gregorio VII",
    "05-30": "San Fernando",
    "05-31": "Visitación de la Virgen María",
    "06-05": "San Bonifacio",
    "06-11": "San Bernabé",
    "06-13": "San Antonio de Padua",
    "06-21": "San Luis Gonzaga",
    "06-23": "San José Cafasso · Víspera de San Juan",
    "06-24": "Natividad de San Juan Bautista",
    "06-28": "San Ireneo",
    "06-29": "San Pedro y San Pablo",
    "07-04": "Santa Isabel de Portugal",
    "07-07": "San Fermín",
    "07-11": "San Benito",
    "07-16": "Nuestra Señora del Carmen",
    "07-22": "Santa María Magdalena",
    "07-25": "Santiago Apóstol",
    "07-26": "San Joaquín y Santa Ana",
    "07-29": "Santa Marta",
    "07-31": "San Ignacio de Loyola",
    "08-04": "San Juan María Vianney",
    "08-08": "Santo Domingo de Guzmán",
    "08-10": "San Lorenzo",
    "08-11": "Santa Clara",
    "08-15": "Asunción de la Virgen María",
    "08-16": "San Roque",
    "08-20": "San Bernardo",
    "08-24": "San Bartolomé",
    "08-25": "San Luis Rey de Francia",
    "08-27": "Santa Mónica",
    "08-28": "San Agustín",
    "09-08": "Natividad de la Virgen · Virgen de Orito",
    "09-14": "Exaltación de la Santa Cruz",
    "09-15": "Nuestra Señora de los Dolores",
    "09-21": "San Mateo Evangelista",
    "09-24": "Nuestra Señora de la Merced",
    "09-29": "Santos Arcángeles Miguel, Gabriel y Rafael",
    "10-02": "Santos Ángeles Custodios",
    "10-04": "San Francisco de Asís",
    "10-07": "Nuestra Señora del Rosario",
    "10-09": "San Dionisio · Sant Donís",
    "10-10": "Santo Tomás de Villanueva",
    "10-12": "Nuestra Señora del Pilar",
    "10-13": "San Eduardo",
    "10-15": "Santa Teresa de Jesús",
    "10-18": "San Lucas Evangelista",
    "10-28": "Santos Simón y Judas",
    "11-01": "Todos los Santos",
    "11-02": "Conmemoración de los Fieles Difuntos",
    "11-04": "San Carlos Borromeo",
    "11-09": "Nuestra Señora de la Almudena",
    "11-11": "San Martín de Tours",
    "11-17": "Santa Isabel de Hungría",
    "11-22": "Santa Cecilia",
    "11-23": "San Clemente I",
    "11-25": "Santa Catalina de Alejandría",
    "11-27": "San Facundo y San Primitivo",
    "11-30": "San Andrés Apóstol",
    "12-03": "San Francisco Javier",
    "12-04": "Santa Bárbara",
    "12-06": "San Nicolás de Bari",
    "12-07": "San Ambrosio",
    "12-08": "Inmaculada Concepción",
    "12-09": "San Juan Diego · La Purísima",
    "12-12": "Nuestra Señora de Guadalupe",
    "12-13": "Santa Lucía",
    "12-14": "San Juan de la Cruz",
    "12-16": "Santa Adelaida",
    "12-17": "San Lázaro",
    "12-18": "Nuestra Señora de la Esperanza",
    "12-21": "San Pedro Canisio",
    "12-24": "San Delfín · Nochebuena",
    "12-25": "Natividad del Señor (Navidad)",
    "12-26": "San Esteban",
    "12-27": "San Juan Evangelista",
    "12-28": "Santos Inocentes",
    "12-31": "San Silvestre"
  },
  "mutuaInfo": {
    "title": "Instrucciones en caso de accidente · MC MUTUAL",
    "entity": "MC MUTUAL",
    "emergencyPhone": "900 300 144",
    "adminEmail": "admonpersonal@ineco.com",
    "referenceUrl": "https://inecospain.sharepoint.com/sites/MONMUR/SiteAssets/SitePages/Home/Mutua.png?web=1",
    "steps": [
      "Acude al centro asistencial MC MUTUAL más próximo.",
      "Si el accidente se produce fuera de las horas de consulta del centro o desconoces su ubicación, llama al teléfono de urgencias 900 300 144.",
      "En caso de que la gravedad o urgencia del accidente así lo aconseje, dirígete al centro médico más próximo, aunque no pertenezca a MC MUTUAL, y luego contacta con la mutua.",
      "En el teléfono de urgencias te indicarán el procedimiento a seguir y te facilitarán los medios de trabajo al lugar más conveniente.",
      "Se comunicará la situación del accidente a la Gerencia de Administración de Personal en el correo electrónico admonpersonal@ineco.com"
    ]
  },
  "contacts": [
    {
      "id": "cnt-incidencias-h24",
      "role": "Incidencias y H24",
      "name": "SISAC Operaciones H24 · Incidencias en Curso",
      "url": "https://adif365.sharepoint.com/:f:/r/sites/cisac/Documentos%20compartidos/Operaciones%20H24/Incidencias%20en%20curso?csf=1&web=1&e=p5P4oj",
      "urlLabel": "Abrir Incidencias H24",
      "schedule": "24h · 365 días",
      "priority": "emergency",
      "notes": "Seguimiento directo de incidencias activas en la red y acceso a la ficha de Mutua en Recorridos."
    },
    {
      "id": "cnt-bases-jefaturas",
      "role": "Directorio Oficial ADIF",
      "name": "Teléfonos Bases y Jefaturas AV + Contactos Problemas",
      "url": "https://inecospain.sharepoint.com/sites/MONMUR/SiteAssets/SitePages/MONMUR/CONTACTOS-PARA-RESOLUCION-DE-PROBLEMAS.xlsx?web=1",
      "urlLabel": "Abrir Excel Problemas",
      "schedule": "Actualizado Base MDC",
      "priority": "normal",
      "notes": "Consulta de teléfonos de bases, jefaturas y contactos para resolución rápida de incidencias."
    }
  ]
};
