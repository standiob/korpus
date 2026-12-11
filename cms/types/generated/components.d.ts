import type { Schema, Struct } from '@strapi/strapi';

export interface EventOption extends Struct.ComponentSchema {
  collectionName: 'components_event_options';
  info: {
    description: 'Wariant/kategoria uczestnika z cen\u0105, np. Doros\u0142y, Dziecko do 12 lat, Kajak 2-os.';
    displayName: 'Opcja udzia\u0142u';
  };
  attributes: {
    description: Schema.Attribute.String;
    name: Schema.Attribute.String & Schema.Attribute.Required;
    price: Schema.Attribute.Decimal &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMax<
        {
          min: 0;
        },
        number
      >;
  };
}

export interface RegistrationParticipant extends Struct.ComponentSchema {
  collectionName: 'components_registration_participants';
  info: {
    description: 'Osoba obj\u0119ta zg\u0142oszeniem (jedna p\u0142atno\u015B\u0107 mo\u017Ce obejmowa\u0107 rodzin\u0119, dru\u017Cyn\u0119, klas\u0119)';
    displayName: 'Uczestnik';
  };
  attributes: {
    birthDate: Schema.Attribute.Date;
    firstName: Schema.Attribute.String & Schema.Attribute.Required;
    lastName: Schema.Attribute.String & Schema.Attribute.Required;
    option: Schema.Attribute.String & Schema.Attribute.Required;
    priceGr: Schema.Attribute.Integer &
      Schema.Attribute.SetMinMax<
        {
          min: 0;
        },
        number
      >;
  };
}

declare module '@strapi/strapi' {
  export module Public {
    export interface ComponentSchemas {
      'event.option': EventOption;
      'registration.participant': RegistrationParticipant;
    }
  }
}
