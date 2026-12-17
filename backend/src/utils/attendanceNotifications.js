const pool = require('../config/db')

async function insertUniqueNotification({ userId, title, message, type }) {
  if (!userId || !title || !message) return
  try {
    await pool.query(
      `INSERT INTO notifications (user_id, title, message, type)
       SELECT $1::int, $2::varchar(200), $3::text, $4::varchar(20)
       WHERE NOT EXISTS (
         SELECT 1 FROM notifications n
         WHERE n.user_id = $1::int
           AND n.title = $2::varchar(200)
           AND n.message = $3::text
       )`,
      [userId, title.slice(0, 200), message.slice(0, 1000), type]
    )
  } catch (err) {
    console.error('Notification error (attendance request):', err.message)
  }
}

async function notifyAttendanceRequestReviewed({
  studentId,
  requestId,
  status,
  subject,
  classType,
  noOfClasses,
  fromDate,
  toDate,
}) {
  const isApproved = status === 'approved'
  const title = `${isApproved ? 'Attendance Request Approved' : 'Attendance Request Rejected'}: ${subject}`
  const message = `Your extra attendance request for ${subject} (${classType}) — ${noOfClasses} class(es) from ${fromDate} to ${toDate} was ${status} [Req #${requestId}].`
  await insertUniqueNotification({
    userId: studentId,
    title,
    message,
    type: isApproved ? 'success' : 'warning',
  })
}

async function notifyAttendanceRequestWithdrawn({
  studentId,
  requestId,
  subject,
  classType,
  noOfClasses,
  fromDate,
  toDate,
}) {
  const title = `Attendance Request Withdrawn: ${subject}`
  const message = `You withdrew your extra attendance request for ${subject} (${classType}) — ${noOfClasses} class(es) from ${fromDate} to ${toDate} [Req #${requestId}].`
  await insertUniqueNotification({
    userId: studentId,
    title,
    message,
    type: 'info',
  })
}

module.exports = {
  notifyAttendanceRequestReviewed,
  notifyAttendanceRequestWithdrawn,
}
