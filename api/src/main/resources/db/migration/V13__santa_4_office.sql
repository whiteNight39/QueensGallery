-- Data only: the Santa 4 Office hamper from her flier (2 Dec 2026). Runs once; the owner edits it from the admin.
-- The photo is a stock one (Unsplash, NORTHFOLK, free licence) on her Cloudinary until she sends her own.

INSERT INTO public.qg_product (productcode, productname, productcategory, productblurb, productart, productimageurl)
SELECT 'santa-4-office', 'Santa 4 Office', 'Hampers',
       'For your team, office, church or department: a customized journal and pen with Christmas treats and pantry staples.',
       'basket', 'https://res.cloudinary.com/xbsh4kkq/image/upload/v1796175378/queensgallery/products/santa-4-office-stock.jpg'
WHERE NOT EXISTS (SELECT 1 FROM public.qg_product WHERE productcode = 'santa-4-office');

INSERT INTO public.qg_product_option (productoptionproductid, productoptioncode, productoptionlabel, productoptionprice, productoptionsortorder)
SELECT p.productid, 'std', 'Hamper', 60000, 1
FROM public.qg_product p
WHERE p.productcode = 'santa-4-office'
  AND NOT EXISTS (SELECT 1 FROM public.qg_product_option o WHERE o.productoptionproductid = p.productid);

INSERT INTO public.qg_product_content (productcontentproductid, productcontentname, productcontentsortorder)
SELECT p.productid, v.name, v.sortorder
FROM (VALUES
    ('Customized journal', 1),
    ('Customized pen', 2),
    ('Ceres wine', 3),
    ('2kg Basmati rice', 4),
    ('1L oil', 5),
    ('2 sardines', 6),
    ('Maggi', 7),
    ('Pack of tea', 8),
    ('Milk', 9),
    ('Milo', 10),
    ('Pack of chocolate', 11)
) AS v(name, sortorder)
JOIN public.qg_product p ON p.productcode = 'santa-4-office'
WHERE NOT EXISTS (SELECT 1 FROM public.qg_product_content c WHERE c.productcontentproductid = p.productid);
