/**
 * ============================================================================
 * CLASS REGISTRATION SYSTEM - COMPLETE BACKEND ENGINE (Code.gs)
 * ============================================================================
 */

const TIMEZONE = 'Asia/Kuala_Lumpur';

function testEmailPermission() {
    Logger.log('Remaining email quota for today: ' + MailApp.getRemainingDailyQuota());
}

/**
 * ============================================================================
 * FUNCTION 1: Database Preparation & Main Administrator
 * (Already executed in Step 5)
 * ============================================================================
 */
function setupDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.setSpreadsheetTimeZone(TIMEZONE);

  const sheetsConfig = [
    {
      name: 'Courses',
      headers: [
        'CourseID', 'Name', 'Description', 'Instructor', 'Date',
        'StartTime', 'EndTime', 'Location', 'Capacity', 'Deadline',
        'Status', 'PosterURL', 'CreatedAt', 'UpdatedAt'
      ]
    },
    {
      name: 'Registrations',
      headers: [
        'RegID', 'Timestamp', 'CourseID', 'FullName', 'Email',
        'NormalizedEmail', 'Phone', 'Organization', 'Notes', 'Consent',
        'Status', 'EmailStatus', 'EmailSentAt'
      ]
    },
    {
      name: 'Settings',
      headers: ['Key', 'Value', 'Description']
    },
    {
      name: 'EmailLogs',
      headers: ['LogID', 'Timestamp', 'RegID', 'Recipient', 'Subject', 'Status', 'ErrorMessage']
    }
  ];

  sheetsConfig.forEach(cfg => {
    let sheet = ss.getSheetByName(cfg.name);
    if (!sheet) sheet = ss.insertSheet(cfg.name);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(cfg.headers);
      sheet.getRange(1, 1, 1, cfg.headers.length)
           .setFontWeight('bold').setBackground('#0f3d3e').setFontColor('#ffffff');
      sheet.setFrozenRows(1);
    }
  });

  const defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && ss.getSheets().length > 1) ss.deleteSheet(defaultSheet);

  const settingsSheet = ss.getSheetByName('Settings');
  if (settingsSheet.getLastRow() <= 1) {
    settingsSheet.appendRow([
      'ORG_NAME',
      'Malaysian Digital Skills Academy',
      'Name of the organizing organization'
    ]);
    settingsSheet.appendRow([
      'ORG_EMAIL',
      Session.getActiveUser().getEmail() || 'admin@example.my',
      'Official contact email for the administration team'
    ]);
    settingsSheet.appendRow([
      'ORG_PHONE',
      '03-8890 1234',
      'Administration team contact phone number / WhatsApp'
    ]);
  }

  const ownerEmail = Session.getActiveUser().getEmail().trim().toLowerCase();
  const props = PropertiesService.getScriptProperties();
  if (ownerEmail && !props.getProperty('ADMIN_EMAILS')) {
    props.setProperty('ADMIN_EMAILS', ownerEmail);
  }
}

/**
 * ============================================================================
 * WEB PAGE CONTROLLER (doGet) - Separates Public Portal & Admin Portal
 * ============================================================================
 */
function doGet(e) {
  const page = (e && e.parameter && e.parameter.page)
    ? String(e.parameter.page).toLowerCase()
    : 'register';

  const preselectedCourseId = (e && e.parameter && e.parameter.courseId)
    ? String(e.parameter.courseId)
    : '';

  if (page === 'admin') {
    // Strictly verify the Google user's identity on the backend
    const auth = checkAdminAccess();

    if (!auth.isAdmin) {
      return HtmlService.createHtmlOutput(`
        <div style="font-family:sans-serif;max-width:480px;margin:80px auto;padding:30px;border:1px solid #fecaca;background:#fef2f2;border-radius:16px;text-align:center;">
          <h2 style="color:#991b1b;margin-top:0;">Administrator Access Denied</h2>
          <p style="color:#7f1d1d;font-size:14px;">Your current Google account (<strong>${escapeHtml(auth.email || 'Not logged in')}</strong>) does not have permission to access the Admin Portal.</p>
          <p style="color:#991b1b;font-size:12px;">Please sign in using a registered administrator Google account.</p>
        </div>
      `).setTitle('Access Denied - Class Registration System');
    }

    const template = HtmlService.createTemplateFromFile('Admin');
    template.adminEmail = auth.email;
    template.webAppUrl = ScriptApp.getService().getUrl();

    return template.evaluate()
      .setTitle('Admin Portal - Class Registration System')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
      .addMetaTag('viewport', 'width=device-width, initial-scale=1.0');
  }

  // Default: Public Participant Portal (Does not expose any admin data)
  const pubTemplate = HtmlService.createTemplateFromFile('Public');
  pubTemplate.preselectedCourseId = preselectedCourseId;

  return pubTemplate.evaluate()
    .setTitle('Course & Workshop Registration')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0');
}

/**
 * ============================================================================
 * SECURITY & UTILITY FUNCTIONS
 * ============================================================================
 */
function checkAdminAccess() {
  const email = (Session.getActiveUser().getEmail() || '').trim().toLowerCase();
  const allowedStr = PropertiesService.getScriptProperties().getProperty('ADMIN_EMAILS') || '';
  const allowedList = allowedStr.split(',').map(item => item.trim().toLowerCase()).filter(Boolean);

  return {
    isAdmin: Boolean(email && allowedList.includes(email)),
    email: email
  };
}

function requireAdmin() {
  const auth = checkAdminAccess();

  if (!auth.isAdmin) {
    throw new Error('Access denied. Please sign in as an administrator.');
  }

  return auth.email;
}

// Protect against Formula Injection in Google Sheets & CSV
function sanitizeForSheet(val) {
  if (val === null || val === undefined) return '';

  let str = String(val).trim();

  if (/^[=+\-@\t\r]/.test(str)) {
    str = "'" + str;
  }

  return str;
}

// Protect against HTML Injection in Emails
function escapeHtml(str) {
  if (!str) return '';

  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function nowMalaysiaString() {
  return Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
}

function todayMalaysiaDate() {
  return Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd');
}

function getSettingsMap() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Settings');
  const data = sheet.getDataRange().getValues();
  const map = {};

  for (let i = 1; i < data.length; i++) {
    if (data[i][0]) map[String(data[i][0])] = String(data[i][1] || '');
  }

  return map;
}

/**
 * ============================================================================
 * PUBLIC API (ACCESSIBLE BY THE PARTICIPANT PORTAL)
 * ============================================================================
 */
function getPublicPortalData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const courseSheet = ss.getSheetByName('Courses');
  const regSheet = ss.getSheetByName('Registrations');
  const settings = getSettingsMap();

  const cData = courseSheet.getDataRange().getValues();
  const rData = regSheet.getDataRange().getValues();
  const today = todayMalaysiaDate();

  // Count confirmed participants for each course (without exposing personal information)
  const validCounts = {};

  for (let i = 1; i < rData.length; i++) {
    const cId = String(rData[i][2]);
    const status = String(rData[i][10]);

    if (status === 'Confirmed') {
      validCounts[cId] = (validCounts[cId] || 0) + 1;
    }
  }

  const openCourses = [];

  for (let i = 1; i < cData.length; i++) {
    const row = cData[i];
    const status = String(row[10]);

    const deadline = row[9] instanceof Date
      ? Utilities.formatDate(row[9], TIMEZONE, 'yyyy-MM-dd')
      : String(row[9]);

    if (status === 'Open') {
      const id = String(row[0]);
      const capacity = Number(row[8]) || 0;
      const used = validCounts[id] || 0;
      const remaining = Math.max(0, capacity - used);
      const isExpired = deadline && today > deadline;

      openCourses.push({
        id: id,
        name: String(row[1]),
        desc: String(row[2]),
        instructor: String(row[3]),
        date: row[4] instanceof Date
          ? Utilities.formatDate(row[4], TIMEZONE, 'yyyy-MM-dd')
          : String(row[4]),
        startTime: formatTimeForInput(row[5]),
        endTime: formatTimeForInput(row[6]),
        location: String(row[7]),
        capacity: capacity,
        remaining: remaining,
        deadline: deadline,
        isExpired: isExpired,
        poster: String(row[11] || '')
      });
    }
  }

  return {
    orgName: settings.ORG_NAME || 'Malaysian Digital Skills Academy',
    orgEmail: settings.ORG_EMAIL || '',
    orgPhone: settings.ORG_PHONE || '',
    courses: openCourses
  };
}

function submitPublicRegistration(payload) {
  // Use LockService to prevent simultaneous registrations from exceeding course capacity
  const lock = LockService.getScriptLock();

  try {
    lock.waitLock(15000);
  } catch (e) {
    return {
      success: false,
      message: 'The server is currently busy processing another registration. Please try again shortly.'
    };
  }

  try {
    const courseId = String(payload.courseId || '').trim();
    const fullName = String(payload.fullName || '').trim();
    const email = String(payload.email || '').trim();
    const normalizedEmail = email.toLowerCase();
    const phone = String(payload.phone || '').trim();
    const org = String(payload.org || '').trim();
    const notes = String(payload.notes || '').trim();
    const consent = Boolean(payload.consent);

    if (!courseId || !fullName || !email || !phone || !consent) {
      return {
        success: false,
        message: 'Please complete all required fields and check the consent box.'
      };
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return {
        success: false,
        message: 'Invalid email address format.'
      };
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const courseSheet = ss.getSheetByName('Courses');
    const regSheet = ss.getSheetByName('Registrations');

    // 1. Retrieve course information
    const cData = courseSheet.getDataRange().getValues();
    let courseObj = null;

    for (let i = 1; i < cData.length; i++) {
      if (String(cData[i][0]) === courseId) {
        courseObj = {
          id: String(cData[i][0]),
          name: String(cData[i][1]),
          instructor: String(cData[i][3]),
          date: cData[i][4] instanceof Date
            ? Utilities.formatDate(cData[i][4], TIMEZONE, 'yyyy-MM-dd')
            : String(cData[i][4]),
          startTime: formatTimeForInput(cData[i][5]),
          endTime: formatTimeForInput(cData[i][6]),
          location: String(cData[i][7]),
          capacity: Number(cData[i][8]) || 0,
          deadline: cData[i][9] instanceof Date
            ? Utilities.formatDate(cData[i][9], TIMEZONE, 'yyyy-MM-dd')
            : String(cData[i][9]),
          status: String(cData[i][10])
        };

        break;
      }
    }

    if (!courseObj) {
      return {
        success: false,
        message: 'The selected course could not be found.'
      };
    }

    if (courseObj.status !== 'Open') {
      return {
        success: false,
        message: 'Sorry, registration for this course is currently closed.'
      };
    }

    const today = todayMalaysiaDate();

    if (courseObj.deadline && today > courseObj.deadline) {
      return {
        success: false,
        message: 'Sorry, the registration deadline for this course has passed.'
      };
    }

    // 2. Check for duplicate registrations and calculate current capacity
    const rData = regSheet.getDataRange().getValues();
    let currentValidCount = 0;

    for (let i = 1; i < rData.length; i++) {
      const rCourseId = String(rData[i][2]);
      const rNormEmail = String(rData[i][5]).toLowerCase();
      const rStatus = String(rData[i][10]);

      if (rCourseId === courseId && rStatus === 'Confirmed') {
        currentValidCount++;

        if (rNormEmail === normalizedEmail) {
          return {
            success: false,
            message: 'This email address is already registered for this course.'
          };
        }
      }
    }

    if (currentValidCount >= courseObj.capacity) {
      return {
        success: false,
        message: 'Sorry, this course has just reached its maximum capacity.'
      };
    }

    // 3. Save the registration record to Google Sheets
    const regId = 'REG-' +
      Utilities.formatDate(new Date(), TIMEZONE, 'yyMMdd') +
      '-' + Math.floor(1000 + Math.random() * 9000);

    const timestamp = nowMalaysiaString();

    const newRow = [
      regId,
      timestamp,
      courseId,
      sanitizeForSheet(fullName),
      sanitizeForSheet(email),
      normalizedEmail,
      sanitizeForSheet(phone),
      sanitizeForSheet(org),
      sanitizeForSheet(notes),
      'Yes',
      'Confirmed',
      'Pending',
      ''
    ];

    regSheet.appendRow(newRow);
    SpreadsheetApp.flush();

    // 4. Attempt to send the automatic confirmation email
    const emailResult = sendConfirmationEmailInternal(regId, fullName, email, courseObj);

    // Update the email status in the newly added row
    const lastRow = regSheet.getLastRow();

    regSheet.getRange(lastRow, 12).setValue(emailResult.success ? 'Successful' : 'Failed');

    if (emailResult.success) {
      regSheet.getRange(lastRow, 13).setValue(nowMalaysiaString());
    }

    return {
      success: true,
      regId: regId,
      fullName: fullName,
      email: email,
      courseName: courseObj.name,
      dateTime: `${courseObj.date} (${courseObj.startTime} - ${courseObj.endTime})`,
      location: courseObj.location,
      emailSent: emailResult.success
    };

  } catch (err) {
    Logger.log('Error in submitPublicRegistration: ' + err.message);

    return {
      success: false,
      message: 'A technical error occurred while processing your registration. Please try again.'
    };

  } finally {
    lock.releaseLock();
  }
}

/**
 * ============================================================================
 * HTML CONFIRMATION EMAIL SENDER & LOGGING
 * ============================================================================
 */
function sendConfirmationEmailInternal(regId, fullName, recipientEmail, courseObj) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const logSheet = ss.getSheetByName('EmailLogs');
  const settings = getSettingsMap();

  const orgName = settings.ORG_NAME || 'Course Administration Team';
  const orgEmail = settings.ORG_EMAIL || '';
  const orgPhone = settings.ORG_PHONE || '';

  const subject = `Registration Confirmation – ${courseObj.name}`;

  const htmlBody = `
    <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;background:#ffffff;">
      <div style="background:#0f3d3e;padding:28px 24px;text-align:center;color:#ffffff;">
        <p style="margin:0 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#5eead4;">Official Confirmation Receipt</p>
        <h1 style="margin:0;font-size:22px;">Your Registration Has Been Confirmed!</h1>
      </div>
      <div style="padding:28px 24px;color:#1e293b;line-height:1.6;">
        <p>Dear <strong>${escapeHtml(fullName)}</strong>,</p>
        <p>Thank you for registering. Below are the details of your registration confirmation:</p>

        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:18px;margin:20px 0;">
          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            <tr><td style="padding:6px 0;color:#64748b;width:38%;">Registration ID:</td><td style="padding:6px 0;font-weight:bold;color:#0f3d3e;">${escapeHtml(regId)}</td></tr>
            <tr><td style="padding:6px 0;color:#64748b;">Course Name:</td><td style="padding:6px 0;font-weight:bold;">${escapeHtml(courseObj.name)}</td></tr>
            <tr><td style="padding:6px 0;color:#64748b;">Date:</td><td style="padding:6px 0;">${escapeHtml(courseObj.date)}</td></tr>
            <tr><td style="padding:6px 0;color:#64748b;">Time:</td><td style="padding:6px 0;">${escapeHtml(courseObj.startTime)} - ${escapeHtml(courseObj.endTime)}</td></tr>
            <tr><td style="padding:6px 0;color:#64748b;">Location / Link:</td><td style="padding:6px 0;">${escapeHtml(courseObj.location)}</td></tr>
          </table>
        </div>

        <p style="font-size:13px;color:#475569;">Please keep this email for your reference. If you have any questions, please contact the administration team:</p>
        <p style="font-size:13px;color:#0f3d3e;font-weight:600;margin-bottom:0;">${escapeHtml(orgName)}<br>
        <span style="font-weight:normal;color:#64748b;">Email: ${escapeHtml(orgEmail)} | Tel: ${escapeHtml(orgPhone)}</span></p>
      </div>
      <div style="background:#f1f5f9;padding:14px 24px;text-align:center;font-size:11px;color:#64748b;">
        This email was automatically generated by the Class Registration System.
      </div>
    </div>
  `;

  const logId = 'LOG-' + Date.now();

  try {
    if (MailApp.getRemainingDailyQuota() < 1) {
      throw new Error('Google daily email sending quota has been exhausted.');
    }

    MailApp.sendEmail({
      to: recipientEmail,
      subject: subject,
      htmlBody: htmlBody,
      name: orgName
    });

    logSheet.appendRow([
      logId,
      nowMalaysiaString(),
      regId,
      recipientEmail,
      subject,
      'Successful',
      ''
    ]);

    return { success: true };

  } catch (err) {
    logSheet.appendRow([
      logId,
      nowMalaysiaString(),
      regId,
      recipientEmail,
      subject,
      'Failed',
      err.message
    ]);

    return {
      success: false,
      error: err.message
    };
  }
}

/**
 * ============================================================================
 * ADMINISTRATOR API (PROTECTED BY requireAdmin())
 * ============================================================================
 */
function formatTimeForInput(value) {
  if (value instanceof Date) {
    return Utilities.formatDate(value, TIMEZONE, 'HH:mm');
  }

  if (typeof value === 'number' && !isNaN(value)) {
    const totalMinutes = Math.round(value * 24 * 60);
    const hours = Math.floor(totalMinutes / 60) % 24;
    const minutes = totalMinutes % 60;

    return String(hours).padStart(2, '0') + ':' +
           String(minutes).padStart(2, '0');
  }

  const time = String(value || '').trim();

  // Normalize values such as 9:00 or 09:00:00
  const match = time.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);

  if (match) {
    return match[1].padStart(2, '0') + ':' + match[2];
  }

  return '';
}

function getAdminDashboardData() {
  requireAdmin();

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const cData = ss.getSheetByName('Courses').getDataRange().getValues();
  const rData = ss.getSheetByName('Registrations').getDataRange().getValues();
  const settings = getSettingsMap();

  const courses = [];

  for (let i = 1; i < cData.length; i++) {
    const r = cData[i];

    if (!r[0]) continue;

    courses.push({
      id: String(r[0]),
      name: String(r[1]),
      desc: String(r[2]),
      instructor: String(r[3]),
      date: r[4] instanceof Date
        ? Utilities.formatDate(r[4], TIMEZONE, 'yyyy-MM-dd')
        : String(r[4]),
      //startTime: String(r[5]),
      //endTime: String(r[6]),
      startTime: formatTimeForInput(r[5]),
      endTime: formatTimeForInput(r[6]),
      location: String(r[7]),
      capacity: Number(r[8]) || 0,
      deadline: r[9] instanceof Date
        ? Utilities.formatDate(r[9], TIMEZONE, 'yyyy-MM-dd')
        : String(r[9]),
      status: String(r[10]),
      poster: String(r[11] || '')
    });
  }

  const registrations = [];

  for (let i = 1; i < rData.length; i++) {
    const r = rData[i];

    if (!r[0]) continue;

    registrations.push({
      id: String(r[0]),
      timestamp: r[1] instanceof Date
        ? Utilities.formatDate(r[1], TIMEZONE, 'yyyy-MM-dd HH:mm')
        : String(r[1]),
      courseId: String(r[2]),
      name: String(r[3]),
      email: String(r[4]),
      phone: String(r[6]),
      org: String(r[7] || ''),
      notes: String(r[8] || ''),
      status: String(r[10]),
      emailStatus: String(r[11] || 'Failed')
    });
  }

  return {
    courses: courses,
    registrations: registrations,
    settings: settings,
    currentMonthPrefix: Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM'),
    webAppUrl: ScriptApp.getService().getUrl()
  };
}

function adminSaveCourse(courseObj) {
  requireAdmin();

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Courses');
  const data = sheet.getDataRange().getValues();
  const now = nowMalaysiaString();

  if (courseObj.id) {
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === courseObj.id) {
        const rowNum = i + 1;

        sheet.getRange(rowNum, 2, 1, 11).setValues([[
          sanitizeForSheet(courseObj.name),
          sanitizeForSheet(courseObj.desc),
          sanitizeForSheet(courseObj.instructor),
          courseObj.date,
          courseObj.startTime,
          courseObj.endTime,
          sanitizeForSheet(courseObj.location),
          Number(courseObj.capacity),
          courseObj.deadline,
          courseObj.status,
          sanitizeForSheet(courseObj.poster || '')
        ]]);

        sheet.getRange(rowNum, 14).setValue(now);

        return {
          success: true,
          message: 'Course information has been updated.'
        };
      }
    }
  }

  const newId = 'KRS-' + Math.floor(1000 + Math.random() * 9000);

  sheet.appendRow([
    newId,
    sanitizeForSheet(courseObj.name),
    sanitizeForSheet(courseObj.desc),
    sanitizeForSheet(courseObj.instructor),
    courseObj.date,
    courseObj.startTime,
    courseObj.endTime,
    sanitizeForSheet(courseObj.location),
    Number(courseObj.capacity),
    courseObj.deadline,
    courseObj.status,
    sanitizeForSheet(courseObj.poster || ''),
    now,
    now
  ]);

  return {
    success: true,
    message: 'New course has been successfully added.'
  };
}

function adminArchiveCourse(courseId) {
  requireAdmin();

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Courses');
  const data = sheet.getDataRange().getValues();

  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === courseId) {
      sheet.getRange(i + 1, 11).setValue('Archived');
      sheet.getRange(i + 1, 14).setValue(nowMalaysiaString());

      return {
        success: true,
        message: 'Course has been archived.'
      };
    }
  }

  return {
    success: false,
    message: 'Course not found.'
  };
}

function adminCancelRegistration(regId) {
  requireAdmin();

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Registrations');
  const data = sheet.getDataRange().getValues();

  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === regId) {
      sheet.getRange(i + 1, 11).setValue('Cancelled');

      return {
        success: true,
        message: 'Registration has been successfully cancelled.'
      };
    }
  }

  return {
    success: false,
    message: 'Registration record not found.'
  };
}

function adminResendEmail(regId) {
  requireAdmin();

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const regSheet = ss.getSheetByName('Registrations');
  const courseSheet = ss.getSheetByName('Courses');

  const rData = regSheet.getDataRange().getValues();
  const cData = courseSheet.getDataRange().getValues();

  for (let i = 1; i < rData.length; i++) {
    if (String(rData[i][0]) === regId) {
      const courseId = String(rData[i][2]);
      const fullName = String(rData[i][3]);
      const email = String(rData[i][4]);

      let courseObj = null;

      for (let j = 1; j < cData.length; j++) {
        if (String(cData[j][0]) === courseId) {
          courseObj = {
            name: String(cData[j][1]),
            date: cData[j][4] instanceof Date
              ? Utilities.formatDate(cData[j][4], TIMEZONE, 'yyyy-MM-dd')
              : String(cData[j][4]),
            startTime: formatTimeForInput(cData[j][5]),
            endTime: formatTimeForInput(cData[j][6]),
            location: String(cData[j][7])
          };

          break;
        }
      }

      if (!courseObj) {
        return {
          success: false,
          message: 'Course information not found.'
        };
      }

      const res = sendConfirmationEmailInternal(regId, fullName, email, courseObj);

      regSheet.getRange(i + 1, 12).setValue(res.success ? 'Successful' : 'Failed');

      if (res.success) {
        regSheet.getRange(i + 1, 13).setValue(nowMalaysiaString());
      }

      return res.success
        ? {
            success: true,
            message: 'Confirmation email has been successfully resent.'
          }
        : {
            success: false,
            message: 'Failed to send email: ' + res.error
          };
    }
  }

  return {
    success: false,
    message: 'Record not found.'
  };
}

function adminSaveSettings(orgName, orgEmail, orgPhone) {
  requireAdmin();

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Settings');
  const data = sheet.getDataRange().getValues();

  const updates = {
    ORG_NAME: orgName,
    ORG_EMAIL: orgEmail,
    ORG_PHONE: orgPhone
  };

  for (let i = 1; i < data.length; i++) {
    const key = String(data[i][0]);

    if (updates[key] !== undefined) {
      sheet.getRange(i + 1, 2).setValue(sanitizeForSheet(updates[key]));
    }
  }

  return {
    success: true,
    message: 'Organizer settings have been successfully saved.'
  };
}
