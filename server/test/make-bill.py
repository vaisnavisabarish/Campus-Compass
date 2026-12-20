"""Generate sample restaurant bills (PNG) for demoing the OCR proof upload.
usage: python3 make-bill.py "Restaurant Name" out.png [--days-ago N] [--bill-no 10432] [--total 480]
"""
import sys, argparse, datetime, random
from PIL import Image, ImageDraw, ImageFont

ap = argparse.ArgumentParser()
ap.add_argument('name'); ap.add_argument('out')
ap.add_argument('--days-ago', type=int, default=1)
ap.add_argument('--bill-no', default=str(random.randint(10000, 99999)))
ap.add_argument('--total', type=int, default=0)
a = ap.parse_args()

FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf'
BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf'
try:
    f, fb, fh = ImageFont.truetype(FONT, 26), ImageFont.truetype(BOLD, 26), ImageFont.truetype(BOLD, 38)
except OSError:
    f = fb = fh = ImageFont.load_default()

items = [('Masala Dosa', 2, 70), ('Filter Coffee', 2, 30), ('Medu Vada', 1, 55)]
sub = sum(q * p for _, q, p in items)
gst = round(sub * 0.05, 2)
total = a.total or round(sub + gst)
date = (datetime.date.today() - datetime.timedelta(days=a.days_ago)).strftime('%d/%m/%Y')

img = Image.new('RGB', (620, 820), 'white')
d = ImageDraw.Draw(img)
y = 30
d.text((310, y), a.name.upper(), font=fh, fill='black', anchor='mt'); y += 60
d.text((310, y), 'Koramangala, Bengaluru', font=f, fill='black', anchor='mt'); y += 36
d.text((310, y), 'GSTIN 29ABCDE1234F1Z5', font=f, fill='black', anchor='mt'); y += 50
d.text((30, y), f'Bill No: {a.bill_no}', font=f, fill='black'); y += 36
d.text((30, y), f'Date: {date}   Time: 13:42', font=f, fill='black'); y += 50
d.text((30, y), '-' * 40, font=f, fill='black'); y += 34
d.text((30, y), 'Item              Qty  Rate  Amt', font=fb, fill='black'); y += 36
for n, q, p in items:
    d.text((30, y), f'{n:<17} {q:>2}  {p:>4}  {q*p:>4}', font=f, fill='black'); y += 36
d.text((30, y), '-' * 40, font=f, fill='black'); y += 34
d.text((30, y), f'Sub Total              {sub:>8.2f}', font=f, fill='black'); y += 36
d.text((30, y), f'GST 5%                 {gst:>8.2f}', font=f, fill='black'); y += 40
d.text((30, y), f'GRAND TOTAL    Rs. {total:>8.2f}', font=fb, fill='black'); y += 60
d.text((310, y), 'Thank you! Visit again', font=f, fill='black', anchor='mt')
img.save(a.out)
