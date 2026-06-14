const express = require('express');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const Volunteer = require('../models/Volunteer');
const Event = require('../models/Event');
const VolunteerEvent = require('../models/VolunteerEvent');
const { authenticate, authorizeAdmin } = require('../middleware/auth');
const router = express.Router();

router.get('/volunteers/pdf', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const { city, interest, availability, status } = req.query;
    const filter = {};
    if (city) filter.city = city;
    if (interest) filter.interest = { $regex: interest, $options: 'i' };
    if (availability) filter.availability = availability;
    if (status) filter.status = status;

    const volunteers = await Volunteer.find(filter).sort({ registration_date: -1 });

    const doc = new PDFDocument({ margin: 30, size: 'A4', layout: 'landscape' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=volunteers_report.pdf');
    doc.pipe(res);

    doc.fontSize(20).font('Helvetica-Bold').text('NayePankh Foundation', { align: 'center' });
    doc.fontSize(14).text('Volunteer Report', { align: 'center' });
    doc.fontSize(10).font('Helvetica').text(`Generated: ${new Date().toLocaleDateString()}`, { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).text(`Total Volunteers: ${volunteers.length}`, { align: 'left' });
    doc.moveDown(0.5);

    const headers = ['ID', 'Name', 'Email', 'Mobile', 'City', 'Interest', 'Status'];
    const columnWidths = [60, 130, 160, 100, 80, 120, 70];
    let y = doc.y;
    let x = 30;

    doc.fontSize(8).font('Helvetica-Bold');
    doc.rect(30, y, doc.page.width - 60, 18).fill('#2563eb');
    doc.fill('#ffffff');
    headers.forEach((h, i) => {
      doc.text(h, x + 3, y + 4, { width: columnWidths[i], align: 'left' });
      x += columnWidths[i];
    });
    doc.fill('#000000');
    y += 18;

    doc.font('Helvetica').fontSize(7);
    volunteers.forEach((v, idx) => {
      if (y > doc.page.height - 40) {
        doc.addPage(); y = 30; x = 30;
        doc.fontSize(8).font('Helvetica-Bold');
        doc.rect(30, y, doc.page.width - 60, 18).fill('#2563eb');
        doc.fill('#ffffff');
        headers.forEach((h, i) => { doc.text(h, x + 3, y + 4, { width: columnWidths[i], align: 'left' }); x += columnWidths[i]; });
        doc.fill('#000000');
        y += 18;
        doc.font('Helvetica').fontSize(7);
      }
      if (idx % 2 === 0) { doc.rect(30, y, doc.page.width - 60, 16).fill('#f3f4f6'); doc.fill('#000000'); }
      x = 30;
      const id = v.volunteerId;
      doc.text(id, x + 2, y + 4, { width: columnWidths[0] - 4 }); x += columnWidths[0];
      doc.text((v.full_name || '').substring(0, 20), x + 2, y + 4, { width: columnWidths[1] - 4 }); x += columnWidths[1];
      doc.text((v.email || '').substring(0, 22), x + 2, y + 4, { width: columnWidths[2] - 4 }); x += columnWidths[2];
      doc.text(v.mobile || '', x + 2, y + 4, { width: columnWidths[3] - 4 }); x += columnWidths[3];
      doc.text(v.city || '', x + 2, y + 4, { width: columnWidths[4] - 4 }); x += columnWidths[4];
      doc.text((v.interest || '').substring(0, 18), x + 2, y + 4, { width: columnWidths[5] - 4 }); x += columnWidths[5];
      doc.text(v.status || '', x + 2, y + 4, { width: columnWidths[6] - 4 });
      y += 16;
    });
    doc.end();
  } catch (error) {
    console.error('PDF generation error:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
});

router.get('/volunteers/excel', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const { city, interest, availability, status } = req.query;
    const filter = {};
    if (city) filter.city = city;
    if (interest) filter.interest = { $regex: interest, $options: 'i' };
    if (availability) filter.availability = availability;
    if (status) filter.status = status;

    const volunteers = await Volunteer.find(filter).sort({ registration_date: -1 });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Volunteers');

    sheet.columns = [
      { header: 'Volunteer ID', key: 'volunteerId', width: 18 },
      { header: 'Full Name', key: 'full_name', width: 25 },
      { header: 'Email', key: 'email', width: 30 },
      { header: 'Mobile', key: 'mobile', width: 15 },
      { header: 'Gender', key: 'gender', width: 10 },
      { header: 'Date of Birth', key: 'dob', width: 15 },
      { header: 'City', key: 'city', width: 15 },
      { header: 'State', key: 'state', width: 15 },
      { header: 'Qualification', key: 'qualification', width: 20 },
      { header: 'Occupation', key: 'occupation', width: 20 },
      { header: 'Interest', key: 'interest', width: 25 },
      { header: 'Availability', key: 'availability', width: 15 },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Registration Date', key: 'registration_date', width: 20 }
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };

    volunteers.forEach((v, i) => {
      sheet.addRow({
        volunteerId: v.volunteerId,
        full_name: v.full_name,
        email: v.email,
        mobile: v.mobile,
        gender: v.gender,
        dob: v.dob ? v.dob.toISOString().split('T')[0] : '',
        city: v.city,
        state: v.state,
        qualification: v.qualification,
        occupation: v.occupation,
        interest: v.interest,
        availability: v.availability,
        status: v.status,
        registration_date: v.registration_date ? v.registration_date.toISOString().split('T')[0] : ''
      });
      if (i % 2 === 0) {
        sheet.getRow(i + 2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
      }
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=volunteers_report.xlsx');
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error('Excel generation error:', error);
    res.status(500).json({ error: 'Failed to generate Excel' });
  }
});

router.get('/events/pdf', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const events = await Event.find().sort({ event_date: -1 });
    const eventIds = events.map(e => e._id);
    const counts = await VolunteerEvent.aggregate([
      { $match: { event: { $in: eventIds } } },
      { $group: { _id: '$event', count: { $sum: 1 } } }
    ]);
    const countMap = {};
    counts.forEach(p => { countMap[p._id.toString()] = p.count; });

    const doc = new PDFDocument({ margin: 30, size: 'A4', layout: 'landscape' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=events_report.pdf');
    doc.pipe(res);

    doc.fontSize(20).font('Helvetica-Bold').text('NayePankh Foundation', { align: 'center' });
    doc.fontSize(14).text('Events Report', { align: 'center' });
    doc.fontSize(10).font('Helvetica').text(`Generated: ${new Date().toLocaleDateString()}`, { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).text(`Total Events: ${events.length}`, { align: 'left' });
    doc.moveDown(0.5);

    const headers = ['ID', 'Event Name', 'Date', 'Location', 'Status', 'Participants'];
    const columnWidths = [40, 200, 100, 130, 80, 70];
    let y = doc.y, x = 30;

    doc.fontSize(9).font('Helvetica-Bold');
    doc.rect(30, y, doc.page.width - 60, 18).fill('#2563eb');
    doc.fill('#ffffff');
    headers.forEach((h, i) => { doc.text(h, x + 3, y + 4, { width: columnWidths[i], align: 'left' }); x += columnWidths[i]; });
    doc.fill('#000000');
    y += 18;

    doc.font('Helvetica').fontSize(8);
    events.forEach((e, idx) => {
      if (y > doc.page.height - 40) {
        doc.addPage(); y = 30; x = 30;
        doc.fontSize(9).font('Helvetica-Bold');
        doc.rect(30, y, doc.page.width - 60, 18).fill('#2563eb');
        doc.fill('#ffffff');
        headers.forEach((h, i) => { doc.text(h, x + 3, y + 4, { width: columnWidths[i], align: 'left' }); x += columnWidths[i]; });
        doc.fill('#000000');
        y += 18;
        doc.font('Helvetica').fontSize(8);
      }
      if (idx % 2 === 0) { doc.rect(30, y, doc.page.width - 60, 16).fill('#f3f4f6'); doc.fill('#000000'); }
      x = 30;
      doc.text(String(e._id).slice(-6), x + 2, y + 4, { width: columnWidths[0] - 4 }); x += columnWidths[0];
      doc.text((e.event_name || '').substring(0, 30), x + 2, y + 4, { width: columnWidths[1] - 4 }); x += columnWidths[1];
      doc.text(e.event_date ? e.event_date.toLocaleDateString() : '', x + 2, y + 4, { width: columnWidths[2] - 4 }); x += columnWidths[2];
      doc.text((e.location || '').substring(0, 20), x + 2, y + 4, { width: columnWidths[3] - 4 }); x += columnWidths[3];
      doc.text(e.status || '', x + 2, y + 4, { width: columnWidths[4] - 4 }); x += columnWidths[4];
      doc.text(String(countMap[e._id.toString()] || 0), x + 2, y + 4, { width: columnWidths[5] - 4 });
      y += 16;
    });
    doc.end();
  } catch (error) {
    console.error('Events PDF error:', error);
    res.status(500).json({ error: 'Failed to generate events PDF' });
  }
});

router.get('/events/excel', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const events = await Event.find().sort({ event_date: -1 });
    const eventIds = events.map(e => e._id);
    const counts = await VolunteerEvent.aggregate([
      { $match: { event: { $in: eventIds } } },
      { $group: { _id: '$event', count: { $sum: 1 } } }
    ]);
    const countMap = {};
    counts.forEach(p => { countMap[p._id.toString()] = p.count; });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Events');

    sheet.columns = [
      { header: 'Event ID', key: 'event_id', width: 12 },
      { header: 'Event Name', key: 'event_name', width: 30 },
      { header: 'Date', key: 'event_date', width: 15 },
      { header: 'Location', key: 'location', width: 25 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Participants', key: 'participant_count', width: 15 }
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };

    events.forEach((e, i) => {
      sheet.addRow({
        event_id: String(e._id).slice(-6).toUpperCase(),
        event_name: e.event_name,
        event_date: e.event_date ? e.event_date.toISOString().split('T')[0] : '',
        location: e.location,
        status: e.status,
        participant_count: countMap[e._id.toString()] || 0
      });
      if (i % 2 === 0) {
        sheet.getRow(i + 2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F4F6' } };
      }
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=events_report.xlsx');
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error('Events Excel error:', error);
    res.status(500).json({ error: 'Failed to generate events Excel' });
  }
});

router.get('/monthly', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const monthly = await Volunteer.aggregate([
      { $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$registration_date' } },
          count: { $sum: 1 }
      }},
      { $sort: { _id: -1 } },
      { $limit: 12 }
    ]);

    const interestData = await Volunteer.aggregate([
      { $match: { interest: { $ne: '' } } },
      { $group: { _id: '$interest', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    const cityData = await Volunteer.aggregate([
      { $match: { city: { $ne: '' } } },
      { $group: { _id: '$city', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    res.json({
      monthly: monthly.map(m => ({ month: m._id, count: m.count })),
      interestData: interestData.map(i => ({ interest: i._id, count: i.count })),
      cityData: cityData.map(c => ({ city: c._id, count: c.count }))
    });
  } catch (error) {
    console.error('Report data error:', error);
    res.status(500).json({ error: 'Failed to fetch report data' });
  }
});

module.exports = router;
