const examples=[
{title:T.msg_1_taster_led,task:T.richtlinien_s_7_eingang_x2_steuert,code:`#include "controller.h"

int main(void)
{
    bit_init(PORTy, 3, IN);
    bit_init(PORTx, 6, OUT);
    while (1)
    {
        bit_write(PORTx, 6, !bit_read(PORTy, 3));
        delay_ms(20);
    }
}`},
{title:T.msg_2_blinkende_led,task:T.y0_ist_abwechselnd_500_ms_ein,code:`#include "controller.h"

int main(void)
{
    bit_init(PORTy, 0, OUT);
    while (1)
    {
        bit_write(PORTy, 0, 1);
        delay_ms(500);
        bit_write(PORTy, 0, 0);
        delay_ms(500);
    }
}`},
{title:T.msg_3_adc_port,task:T.richtlinien_s_7_der_wert_von,code:`#include "controller.h"

int main(void)
{
    byte_init(PORTy, OUT);
    adc_init();
    while (1)
    {
        uint8_t stufe = adc_in2() / 32;
        byte_write(PORTy, 1 << stufe);
        delay_ms(50);
    }
}`},
{title:T.msg_4_lcd_ausgabe,task:T.nach_dem_lcd_beispiel_auf_s,code:`#include "controller.h"

int main(void)
{
    adc_init();
    lcd_init();
    while (1)
    {
        lcd_clear();
        lcd_print("${T.channelTwo}");
        lcd_setcursor(2, 1);
        lcd_byte(adc_in2());
        delay_ms(200);
    }
}`},
{title:'5 · ADC → PWM + LCD',task:T.andern_sie_mit_adc_1_den,code:`#include "controller.h"

uint8_t wert = 0;

int main(void)
{
    adc_init();
    pwm_init();
    pwm_start();
    lcd_init();
    while (1)
    {
        wert = adc_in1();
        pwm_duty_cycle(wert);
        lcd_clear();
        lcd_print("PWM: ");
        lcd_byte(wert);
        delay_ms(100);
    }
}`},
{title:T.msg_6_schleife_und_verzweigung,task:T.gerade_zahlerstande_werden_an_porty_ausgegeben,code:`#include "controller.h"

int main(void)
{
    uint8_t i = 0;
    byte_init(PORTy, OUT);
    for (i = 0; i < 8; i++)
    {
        if (i % 2 == 0)
        {
            byte_write(PORTy, i);
        }
        else
        {
            byte_write(PORTy, 0);
        }
        delay_ms(500);
    }
    return 0;
}`},
{title:T.msg_7_uberlauf_bei_uint8_t,task:T.wahlen_sie_einzelschritt_auf_255_folgt,code:`#include "controller.h"

int main(void)
{
    uint8_t wert = 254;
    wert++;
    wert++;
    wert++;
    return 0;
}`},
{title:T.msg_8_rs232_echo,task:T.offnen_sie_rs232_und_senden_sie,code:`#include "controller.h"

int main(void)
{
    uint8_t c = 0;
    rs232_init();
    while (1)
    {
        c = rs232_get();
        if (c != 0)
        {
            rs232_put(c);
        }
    }
}`}
];
